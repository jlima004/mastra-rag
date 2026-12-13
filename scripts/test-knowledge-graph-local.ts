import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { test } from 'node:test';
import { Mastra } from '@mastra/core/mastra';
import { RequestContext } from '@mastra/core/request-context';
import { createHonoServer } from '@mastra/deployer/server';
import { createRagAgent } from '../src/mastra/rag/agent/agent.ts';
import { formatEvidence, INSUFFICIENT_CONTEXT, prepareEvidence } from '../src/mastra/rag/agent/evidence.ts';
import { sha256 } from '../src/mastra/rag/contracts/ids.ts';
import type { EmbeddingProvider } from '../src/mastra/rag/embeddings/provider.ts';
import { extractGraph } from '../src/mastra/rag/graph/extract.ts';
import { extractReferences, fold } from '../src/mastra/rag/graph/references.ts';
import {
  createKnowledgeGraphBuildWorkflow, KNOWLEDGE_GRAPH_BUILD_ID,
} from '../src/mastra/rag/graph/workflow.ts';
import { persistCatalog, prepareCatalog, SPACE } from '../src/mastra/rag/ingestion/catalog.ts';
import { withTransaction } from '../src/mastra/rag/ingestion/database.ts';
import { upsertProjection } from '../src/mastra/rag/ingestion/projection.ts';
import { MVP_EXPERIMENTAL_CORPUS, validateMvpSnapshot } from '../src/mastra/rag/processing/mvp-corpus.ts';
import { parseRetrievalRequest, retrievePublishedChunks } from '../src/mastra/rag/retrieval/retrieve.ts';
import { createServerAuth, RAG_OPERATOR_ID } from '../src/mastra/security/server-auth.ts';
import { openE2LocalPool, openE2LocalVector } from './e2-local.ts';

function lexicalVector(text: string) {
  const vector = Array<number>(SPACE.dimension).fill(0);
  const words = new Set(fold(text).match(/[a-z0-9]{4,}/g));
  for (const word of words) {
    const bucket = createHash('sha256').update(word).digest().readUInt16LE() % (SPACE.dimension - 1);
    vector[bucket + 1]++;
  }
  const norm = Math.hypot(...vector) || 1;
  return vector.map((value, index) => index === 0 ? 0.25 : value / norm);
}

test('Step P on an empty disposable PostgreSQL 17 with the frozen S512 corpus', { timeout: 90_000 }, async t => {
  const directory = process.env.RAG_DOCUMENT_SNAPSHOT_DIR;
  assert.ok(directory, 'RAG_DOCUMENT_SNAPSHOT_DIR_REQUIRED');
  const vector = await openE2LocalVector();
  const owner = await openE2LocalPool('owner');
  t.after(async () => { await Promise.all([vector.disconnect(), owner.end()]); });
  const db = vector.pool;
  const empty = await owner.query(`
    SELECT 1 FROM rag.source UNION ALL SELECT 1 FROM rag.chunks_te3s_1536_v1
    UNION ALL SELECT 1 FROM rag.knowledge_graph_publication LIMIT 1
  `);
  assert.equal(empty.rowCount, 0, 'STEP_P_REQUIRES_EMPTY_DISPOSABLE_CATALOG');

  const sources = MVP_EXPERIMENTAL_CORPUS.snapshots.map(pin => validateMvpSnapshot(directory, pin));
  const catalogs = sources.map(prepareCatalog);
  const inputs = catalogs.map(catalog => ({ ...catalog.document, ...catalog.set, chunks: catalog.chunks }));
  const expected = extractGraph(inputs);
  const sourceBySet = new Map(catalogs.map((catalog, index) => [catalog.set.chunk_set_id, sources[index]]));
  const chunkById = new Map(catalogs.flatMap(c => c.chunks.map(chunk => [chunk.chunk_id, { chunk, catalog: c }] as const)));
  const vectors = new Map<string, number[]>();

  const workflow = createKnowledgeGraphBuildWorkflow(() => db);
  const start = async (inputData: { mode: 'preview' | 'execute'; expectedFingerprint?: string }, auth = true) => {
    const requestContext = new RequestContext();
    if (auth) requestContext.set('user', { id: RAG_OPERATOR_ID, role: 'admin' });
    return (await workflow.createRun()).start({ inputData, requestContext });
  };
  const execute = (expectedFingerprint: string) => start({ mode: 'execute', expectedFingerprint });
  const vectorDigest = async () => (await owner.query<{ count: number; digest: string }>(`
    SELECT count(*)::int AS count, md5(string_agg(ROW(vector_id,embedding,metadata,namespace)::text, ''
      ORDER BY namespace, vector_id)) AS digest FROM rag.chunks_te3s_1536_v1
  `)).rows[0];

  // Copy validated catalog rows into the disposable database and synthesize projection vectors.
  // This fixture deliberately takes no ingestion or provider path.
  await withTransaction(db, async tx => {
    for (const catalog of catalogs) {
      await persistCatalog(tx, catalog);
      for (const chunk of catalog.chunks) {
        vectors.set(chunk.chunk_id, lexicalVector(catalog.set.normalized_text.slice(chunk.char_start, chunk.char_end)));
      }
      await upsertProjection(tx, catalog, catalog.chunks.map(chunk => ({ chunkId: chunk.chunk_id })),
        catalog.chunks.map(chunk => vectors.get(chunk.chunk_id)!));
      await tx.query(`INSERT INTO rag.index_build (chunk_set_id,space_id,status,embedded_count)
        VALUES ($1,$2,'published',$3)`, [catalog.set.chunk_set_id, SPACE.spaceId, catalog.chunks.length]);
      await tx.query(`INSERT INTO rag.document_publication (document_id,space_id,chunk_set_id,version_fetched_at)
        VALUES ($1,$2,$3,$4)`, [catalog.document.document_id, SPACE.spaceId, catalog.set.chunk_set_id, catalog.version.fetched_at]);
    }
  });
  const vectorBefore = await vectorDigest();
  assert.equal(vectorBefore.count, 204);

  let embeddingCalls = 0;
  const provider: EmbeddingProvider = {
    spaceId: SPACE.spaceId, dimension: SPACE.dimension, maxInputsPerCall: 1, maxInputTokens: 8191,
    async embed(inputs, options) {
      embeddingCalls++;
      assert.equal(options.purpose, 'query');
      assert.equal(inputs.length, 1);
      return { vectors: inputs.map(lexicalVector), usage: { tokens: 1 } };
    },
  };
  const run = (query: string, strategy: 'vector' | 'diversified' | 'graph', sourceIds?: string[],
    store: Parameters<typeof retrievePublishedChunks>[0]['vector'] = vector) => retrievePublishedChunks({
    vector: store, provider, request: parseRetrievalRequest({ query, topK: 18, sourceIds })!,
    signal: new AbortController().signal, namespace: 'public', strategy,
  });
  function withRecordedSeeds(ids: string[], score?: number) {
    return {
      pool: vector.pool,
      async query(params: Parameters<typeof vector.query>[0]) {
        const sets = (params.filter as { chunk_set_id: { $in: string[] } }).chunk_set_id.$in;
        const query = params.queryVector!;
        return ids.filter(id => sets.includes(chunkById.get(id)!.catalog.set.chunk_set_id)).map(id => {
          const { catalog } = chunkById.get(id)!;
          const simulated = vectors.get(id)!;
          return {
            id, score: score ?? simulated.reduce((sum, v, i) => sum + v * query[i], 0) /
              (Math.hypot(...query) * Math.hypot(...simulated)),
            metadata: { chunk_id: id, chunk_set_id: catalog.set.chunk_set_id, document_id: catalog.document.document_id },
          };
        });
      },
    };
  }

  await t.test('authenticates Studio workflow, previews without writes, serializes builders and leaves vectors intact', async () => {
    const token = 'local-step-p-workflow-token-at-least-32-characters';
    const app = await createHonoServer(new Mastra({
      workflows: { [KNOWLEDGE_GRAPH_BUILD_ID]: workflow },
      server: { auth: createServerAuth({ RAG_SERVER_API_TOKEN: token }) },
    }));
    const base = '/api/workflows/' + KNOWLEDGE_GRAPH_BUILD_ID;
    assert.equal((await app.request(base)).status, 401);
    assert.equal((await app.request(base + '/create-run', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}',
    })).status, 401);
    const headers = { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' };
    assert.equal((await app.request(base, { headers })).status, 200);
    const created = await app.request(base + '/create-run', { method: 'POST', headers, body: '{}' });
    assert.equal(created.status, 200);
    const { runId } = await created.json() as { runId: string };
    assert.ok(runId);
    const stream = await app.request(base + '/stream?runId=' + encodeURIComponent(runId), {
      method: 'POST', headers, body: JSON.stringify({ inputData: { mode: 'preview' } }),
    });
    assert.equal(stream.status, 200);
    assert.ok((await stream.text()).includes(expected.fingerprint));
    await assert.rejects(start({ mode: 'preview' }, false), /KNOWLEDGE_GRAPH_OPERATOR_REQUIRED/);
    const preview = await start({ mode: 'preview' });
    assert.equal(preview.status, 'success');
    assert.deepEqual(preview.result, { ...expected.summary, outcome: 'preview' });
    assert.equal((await owner.query('SELECT 1 FROM rag.knowledge_graph_node')).rowCount, 0);
    const missing = await start({ mode: 'execute' });
    assert.equal(missing.status, 'failed');
    assert.match(JSON.stringify(missing), /KNOWLEDGE_GRAPH_PREVIEW_REQUIRED/);
    const stale = await execute(sha256('unexpected fingerprint'));
    assert.equal(stale.status, 'failed');
    assert.match(JSON.stringify(stale), /KNOWLEDGE_GRAPH_PREVIEW_CHANGED/);

    const writes = await Promise.all([execute(expected.fingerprint), execute(expected.fingerprint)]);
    for (const write of writes) assert.equal(write.status, 'success');
    assert.deepEqual(writes.flatMap(write => write.status === 'success' ? [write.result.outcome] : []).sort(),
      ['no_op', 'persisted']);
    assert.equal(embeddingCalls, 0);
    assert.deepEqual(await vectorDigest(), vectorBefore);
    const rights = await owner.query<{ allowed: boolean; rls: boolean }>(`
      SELECT has_table_privilege('anon', oid, 'SELECT') OR has_table_privilege('authenticated', oid, 'SELECT') AS allowed,
        relrowsecurity AS rls FROM pg_class WHERE relnamespace='rag'::regnamespace AND relname IN
        ('knowledge_graph_publication','knowledge_graph_node','knowledge_graph_chunk','knowledge_graph_edge')
    `);
    assert.equal(rights.rowCount, 4);
    assert.ok(rights.rows.every(row => row.rls && !row.allowed));
  });

  await t.test('verifies all node, chunk and edge provenance against the original frozen blocks', async () => {
    const persisted = await db.query('SELECT * FROM rag.knowledge_graph_edge');
    assert.equal(persisted.rowCount, expected.edges.length);
    assert.equal((await db.query('SELECT 1 FROM rag.knowledge_graph_node')).rowCount, expected.nodes.length);
    assert.equal((await db.query('SELECT 1 FROM rag.knowledge_graph_chunk')).rowCount, expected.links.length);
    assert.deepEqual(extractGraph([...inputs].reverse()), expected);
    const nodes = new Map(expected.nodes.map(node => [node.node_id, node]));
    const counts = { articlesCrossingDocuments: 0 };
    for (const link of expected.links) {
      const node = nodes.get(link.node_id)!;
      const { chunk } = chunkById.get(link.chunk_id)!;
      assert.equal(chunk.chunk_set_id, link.chunk_set_id);
      assert.ok(chunk.legal_unit_ids.includes(node.locator));
    }
    for (const edge of expected.edges) {
      const origin = nodes.get(edge.from_node_id)!;
      const target = edge.to_node_id && nodes.get(edge.to_node_id);
      const from = sourceBySet.get(origin.chunk_set_id)!.normalized;
      if (edge.kind === 'contains') {
        assert.ok(target);
        assert.equal(origin.chunk_set_id, target.chunk_set_id);
        if (origin.kind !== 'document' && origin.kind !== 'version') {
          assert.equal(target.locator.slice(0, target.locator.lastIndexOf(':')), origin.locator);
        }
        continue;
      }
      const block = from.blocks.find(block => block.locator === origin.locator &&
        block.start <= edge.evidence_start! && block.end >= edge.evidence_end!);
      assert.ok(block, 'GRAPH_PROVENANCE_MUST_MATCH_EXACT_FROZEN_BLOCK');
      const literal = from.normalizedText.slice(edge.evidence_start, edge.evidence_end);
      assert.ok(literal);
      if (edge.kind === 'reference') {
        assert.ok(extractReferences(block.text).some(ref => block.start + ref.start === edge.evidence_start &&
          block.start + ref.end === edge.evidence_end));
        assert.equal(Boolean(target), !edge.unresolved_reason);
        if (target && target.kind === 'article' && target.chunk_set_id !== origin.chunk_set_id) {
          counts.articlesCrossingDocuments++;
        }
      } else {
        assert.ok(target);
        const to = sourceBySet.get(target.chunk_set_id)!.normalized;
        assert.ok(to.blocks.some(block => block.locator === target.locator &&
          block.start <= edge.target_start! && block.end >= edge.target_end!));
        assert.equal(fold(to.normalizedText.slice(edge.target_start, edge.target_end)), fold(literal));
      }
    }
    assert.ok(counts.articlesCrossingDocuments > 0);
    console.log('STEP_P_GRAPH ' + JSON.stringify({
      ...expected.summary, publications: expected.scope.length, ...counts,
    }));
  });

  const seed = catalogs[0].chunks.find(chunk => chunk.legal_unit_ids.includes('anpd-res-15-2024:anexo1:art1'))!;
  const scenario = 'Como se aplica a comunicação de incidente de segurança?';
  await t.test('bounds hierarchy and cross-act expansion, deduplicates cycles and preserves the original vector ranking', async () => {
    const before = embeddingCalls;
    const regular = await run(scenario, 'vector');
    assert.equal(regular.results.length, 18);
    assert.equal(regular.graph, undefined);

    const graphRun = await run(scenario, 'graph', undefined, withRecordedSeeds([seed.chunk_id], 0));
    assert.equal(embeddingCalls, before + 2);
    const graph = graphRun.graph!;
    const nodes = new Map(expected.nodes.map(node => [node.node_id, node]));
    const observed = graph.traversed.map(edge => ({
      ...edge, from: nodes.get(edge.fromNodeId)!, to: nodes.get(edge.toNodeId)!,
    }));
    assert.ok(observed.some(edge => edge.kind === 'reference' && edge.from.chunk_set_id !== edge.to.chunk_set_id));
    assert.ok(observed.some(edge => edge.kind === 'contains' && edge.depth === 2 && edge.to.kind === 'paragraph'));
    const versionEdges = observed.filter(edge => edge.to.kind === 'version');
    assert.ok(versionEdges.length > 0);
    assert.ok(versionEdges.every(edge => edge.depth === 1 && edge.kind === 'reference' && edge.direction === 'forward'));
    for (const versionEdge of versionEdges) {
      const devices = observed.filter(edge => edge.fromNodeId === versionEdge.toNodeId);
      assert.ok(devices.length <= 2);
      assert.ok(devices.every(edge => edge.depth === 2 && edge.kind === 'contains' && edge.to.kind === 'article'));
    }
    assert.ok(observed.some(edge => edge.from.kind === 'version' && edge.to.kind === 'article'));
    assert.ok(observed.every(edge => edge.depth <= 2 && edge.to.kind !== 'document'));
    const destinations = graph.traversed.map(edge => edge.toNodeId);
    assert.equal(new Set(destinations).size, destinations.length);
    assert.ok(destinations.every(id => !graph.seeds.some(seedNode => seedNode.nodeId === id)));
    assert.equal(new Set(graph.final).size, graph.final.length);
    assert.ok(graphRun.results.length <= 18 && graphRun.results.some(hit => hit.citation.sourceId === sources[2].source.sourceId));
    for (const hit of graphRun.results) {
      const { catalog } = chunkById.get(hit.chunkId)!;
      assert.equal(hit.text, catalog.set.normalized_text.slice(hit.citation.locator.charStart, hit.citation.locator.charEnd));
      assert.equal(hit.citation.url, catalog.version.final_uri);
    }
    assert.ok((await run(scenario, 'graph', [catalogs[0].source.source_id], withRecordedSeeds([seed.chunk_id], 0)))
      .results.every(hit => hit.citation.sourceId === catalogs[0].source.source_id));
    assert.deepEqual(await run(scenario, 'vector'), regular);
  });

  await t.test('recovers complementary sources when the global vector query is concentrated', async () => {
    const concentration = {
      pool: vector.pool,
      query(params: Parameters<typeof vector.query>[0]) {
        const sets = (params.filter as { chunk_set_id: { $in: string[] } }).chunk_set_id.$in;
        return vector.query(sets.length === 1 ? params : {
          ...params, filter: { chunk_set_id: { $in: [catalogs[0].set.chunk_set_id] } },
        });
      },
    };
    const before = embeddingCalls;
    const question = 'Como o encarregado auxilia o controlador na comunicação de incidente de segurança?';
    const baseline = await run(question, 'vector', undefined, concentration);
    const diversified = await run(question, 'diversified', undefined, concentration);
    const graph = await run(question, 'graph', undefined, concentration);
    assert.equal(embeddingCalls, before + 3);
    assert.equal(new Set(baseline.results.map(hit => hit.citation.documentId)).size, 1);
    assert.ok(diversified.results.some(hit => hit.citation.documentId === catalogs[1].document.document_id));
    assert.ok(graph.graph?.seeds.some(seed => chunkById.get(seed.chunkId)?.catalog === catalogs[1]));
    assert.deepEqual(graph.results.slice(0, 4), diversified.results.slice(0, 4));

    const focused = await run('Segundo a LGPD, quando o titular pode revogar o consentimento?', 'diversified');
    assert.equal(focused.results[0].citation.documentId, catalogs[2].document.document_id);
    assert.ok(focused.results.slice(0, 5).filter(hit => hit.citation.documentId === catalogs[2].document.document_id).length >= 4);
  });

  await t.test('preserves abstention, eight literal passages and one simulated generation per call', async () => {
    const before = embeddingCalls;
    let generations = 0;
    let abstain = true;
    const reports: Array<{ outcome: string; selectedIds: number[]; graph?: unknown; passages: { rejection?: string }[] }> = [];
    const agent = createRagAgent((request, signal) => retrievePublishedChunks({
      vector, provider, request, signal, namespace: 'public', strategy: 'graph',
    }), () => async ({ trechos }) => {
      generations++;
      return { output: { pontos: [{
        ponto: 'Ponto de controle', passagens: abstain ? [] : trechos.flatMap(c => c.passagens.map(p => p.id)),
      }] } };
    }, diagnostic => reports.push(diagnostic), { RAG_RETRIEVAL_STRATEGY: 'graph' });
    const outside = 'Como preparar uma sobremesa de chocolate?';
    assert.equal((await agent.generate(outside)).text, INSUFFICIENT_CONTEXT);
    assert.equal(reports[0].outcome, 'model_abstained');
    assert.ok(reports[0].passages.every(passage => passage.rejection === 'not_proposed'));
    abstain = false;
    await agent.generate(scenario);
    assert.equal(reports[1].selectedIds.length, 8);
    assert.ok(reports[1].passages.some(passage => passage.rejection === 'selection_limit'));
    assert.equal(generations, 2);
    assert.equal(embeddingCalls, before + 2);
    assert.doesNotMatch(JSON.stringify(reports), /sobremesa|Como se aplica|Ponto de controle/);
  });

  const traceDirectory = process.env.RAG_STEP_P4_TRACE_DIR ?? process.env.RAG_STEP_O_TRACE_DIR;
  await t.test('compares three offline strategies on unchanged Gold v3 and replays available historical proposals', async () => {
    type Replay = {
      id: string;
      passages: { id: number; chunkId: string; charStart: number; charEnd: number }[];
      diag: {
        outcome: string;
        points: { point: number; passageIds: number[] }[];
        rejectedReferences: { point: number; reason: string; passageId?: number }[];
      };
    };
    type Gold = { id: string; query: string; essential_points: { article: string }[] };
    const stored: Replay[] = traceDirectory ? JSON.parse(await readFile(join(traceDirectory, 'joined.json'), 'utf8')) : [];
    const gold: Gold[] = (await readFile('eval/retrieval/gold-v3.jsonl', 'utf8')).trim().split('\n')
      .map(line => JSON.parse(line));
    assert.equal(gold.length, 7);
    if (traceDirectory) {
      assert.deepEqual(stored.map(row => row.id).sort(), gold.map(row => row.id).sort());
      assert.ok(stored.every(row => row.passages.every(p => chunkById.has(p.chunkId))));
    }
    const sourceLabels = ['Res. 15', 'Res. 18', 'LGPD'];
    const before = embeddingCalls;
    for (const question of gold) {
      const comparisons = [];
      const results = await Promise.all((['vector', 'diversified', 'graph'] as const).map(async strategy => ({
        strategy, response: await run(question.query, strategy),
      })));
      const diversifiedIds = new Set(results[1].response.results.map(hit => hit.chunkId));
      const diversifiedSpans = new Set([...prepareEvidence(results[1].response.results).byId.values()].map(p => p.key));
      assert.deepEqual(results[2].response.graph?.initial.map(hit => hit.chunkId), [...diversifiedIds]);
      const prior = stored.find(row => row.id === question.id);
      for (const { strategy, response } of results) {
        const candidates = response.results;
        const prepared = prepareEvidence(candidates);
        const expected = [...new Set(question.essential_points.map(point => point.article))];
        const first = candidates.find(hit => hit.citation.articleIds.some(id => expected.includes(id)))?.rank;
        const retrieved = new Set(candidates.flatMap(c => c.citation.articleIds));
        const sources = candidates.map(hit => sourceLabels[catalogs.findIndex(c =>
          c.document.document_id === hit.citation.documentId)]);
        const graphOnly = new Set(strategy === 'graph' ? candidates.filter(hit => !diversifiedIds.has(hit.chunkId))
          .map(hit => hit.chunkId) : []);
        assert.ok(candidates.length <= 18 && graphOnly.size <= 6);
        const spanKey = (chunkId: string, start: number, end: number) => {
          const { catalog } = chunkById.get(chunkId)!;
          return JSON.stringify([catalog.document.document_id, catalog.version.version_id, start, end]);
        };
        const newIds = new Map([...prepared.byId].map(([id, p]) => [p.key, id]));
        const priorIds = new Map(prior?.passages.map(p => [p.id, newIds.get(spanKey(p.chunkId, p.charStart, p.charEnd))]));
        const points = prior?.diag.points.map(point => ({
          ponto: String(point.point),
          passagens: [...point.passageIds, ...prior.diag.rejectedReferences.flatMap(ref =>
            ref.point === point.point && ref.reason === 'selection_limit' && ref.passageId ? [ref.passageId] : [])]
            .flatMap(oldId => priorIds.get(oldId) ?? []),
        }));
        const replay = points && formatEvidence({ pontos: points }, prepared.byId);
        assert.ok(!replay || replay.selectedIds.length <= 8);
        if (prior?.diag.outcome === 'model_abstained') assert.equal(replay?.text, INSUFFICIENT_CONTEXT);
        comparisons.push({
          strategy, sourceCounts: sourceLabels.map(label => sources.filter(source => source === label).length),
          expectedArticles: expected.filter(id => retrieved.has(id)).length, total: expected.length, first: first ?? null,
          seedsBySource: response.graph && sourceLabels.map((_, index) => response.graph!.seeds.filter(seed =>
            chunkById.get(seed.chunkId)!.catalog === catalogs[index]).length),
          graphOnly: graphOnly.size,
          replaySelected: replay?.selectedIds.length,
          replayNewGraphSpans: replay?.selectedIds.filter(id => {
            const passage = prepared.byId.get(id)!;
            return graphOnly.has(passage.chunkId) && !diversifiedSpans.has(passage.key);
          }).length,
          replayOutcome: replay?.outcome,
        });
      }
      console.log('STEP_Q_COMPARISON ' + JSON.stringify({ id: question.id, comparisons }));
    }
    assert.equal(embeddingCalls, before + gold.length * 3);
  });

  await t.test('excludes superseded and unpublished versions before rebuilding, and refuses a stale preview', async () => {
    const old = catalogs[2];
    const ghostVersion = sha256('local unpublished replacement version');
    const ghostSet = sha256('local unpublished replacement chunk set');
    await withTransaction(owner, async tx => {
      await tx.query(`INSERT INTO rag.document_version
        (version_id,document_id,content_sha256,final_uri,media_type,charset,byte_size,fetched_at)
        SELECT $1,document_id,$1,final_uri,media_type,charset,byte_size,fetched_at
        FROM rag.document_version WHERE version_id=$2`, [ghostVersion, old.version.version_id]);
      await tx.query(`INSERT INTO rag.chunk_set
        (chunk_set_id, base_chunk_set_id, rendering_identity_version, version_id, document_id,
          pipeline_profile_id, pipeline_profile, normalized_text, normalized_sha256,
          effective_charset, chunk_count, total_byte_budget)
        SELECT $1,$1,rendering_identity_version,$2,document_id,pipeline_profile_id,pipeline_profile,
          normalized_text,normalized_sha256,effective_charset,chunk_count,total_byte_budget
        FROM rag.chunk_set WHERE chunk_set_id=$3`, [ghostSet, ghostVersion, old.set.chunk_set_id]);
      await tx.query(`INSERT INTO rag.index_build (chunk_set_id,space_id,status)
        VALUES ($1,$2,'verified')`, [ghostSet, SPACE.spaceId]);
    });
    const unchanged = await start({ mode: 'preview' });
    assert.equal(unchanged.status, 'success');
    assert.equal(unchanged.result.fingerprint, expected.fingerprint);
    await withTransaction(owner, async tx => {
      await tx.query(`DELETE FROM rag.document_publication WHERE document_id=$1`, [old.document.document_id]);
      await tx.query(`UPDATE rag.index_build SET status='superseded' WHERE chunk_set_id=$1`, [old.set.chunk_set_id]);
    });
    const result = await run(scenario, 'graph', undefined, withRecordedSeeds([seed.chunk_id], 0));
    assert.ok(result.results.every(hit => hit.citation.documentId !== old.document.document_id));
    const diversified = await run(scenario, 'diversified');
    assert.ok(diversified.results.every(hit => hit.citation.documentId !== old.document.document_id));
    const oldNodes = new Set(expected.nodes.filter(node => node.chunk_set_id === old.set.chunk_set_id).map(node => node.node_id));
    assert.ok(result.graph?.traversed.every(edge => !oldNodes.has(edge.fromNodeId) && !oldNodes.has(edge.toNodeId)));
    assert.equal((await execute(expected.fingerprint)).status, 'failed');
    const updated = await start({ mode: 'preview' });
    assert.equal(updated.status, 'success');
    assert.equal(updated.result.publications.length, 2);
    assert.ok(updated.result.references.unresolved > 0);
    assert.equal((await execute(updated.result.fingerprint)).status, 'success');
    assert.equal((await db.query('SELECT 1 FROM rag.knowledge_graph_publication WHERE document_id=$1',
      [old.document.document_id])).rowCount, 0);
    assert.deepEqual(await vectorDigest(), vectorBefore);
  });
});
