import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { after, test } from 'node:test';
import { Mastra } from '@mastra/core/mastra';
import { createHonoServer } from '@mastra/deployer/server';
import { sha256 } from '../src/mastra/rag/contracts/ids.ts';
import { readEmbeddingBudget, reconcileEmbeddingAttempt } from '../src/mastra/rag/embeddings/durable-budget.ts';
import { createEmbeddingProvider } from '../src/mastra/rag/embeddings/openai.ts';
import type { EmbeddingProvider } from '../src/mastra/rag/embeddings/provider.ts';
import { withTransaction } from '../src/mastra/rag/ingestion/database.ts';
import { RETRIEVAL_SPACE } from '../src/mastra/rag/retrieval/query-embedding.ts';
import { parseRetrievalRequest, retrievePublishedChunks } from '../src/mastra/rag/retrieval/retrieve.ts';
import { createRetrievalRoute } from '../src/mastra/rag/retrieval/route.ts';
import { createServerAuth } from '../src/mastra/security/server-auth.ts';
import { openE2LocalPool, openE2LocalVector } from './e2-local.ts';

const vector = await openE2LocalVector();
const owner = await openE2LocalPool('owner');
after(async () => { await Promise.all([vector.disconnect(), owner.end()]); });

const space = RETRIEVAL_SPACE.spaceId;
const sourceId = 'synthetic-step-f';
const publicationDate = '2026-07-17T10:00:00.000Z';
const embedding = [1, ...Array<number>(1535).fill(0)];
const docId = (source: string) => sha256('step-f-doc:' + source);
const setId = (source: string, version: string) => sha256('step-f-set:' + source + ':' + version);
const versionId = (source: string, version: string) => sha256('step-f-version:' + source + ':' + version);
const chunkId = (set: string, ordinal: number) => sha256(set + ':' + ordinal);
const body = 'Art. 4º 🧪 Substituição.\n---\nCorpo sintético.';
const instructions = 'Texto da consulta sintética';
let calls = 0;

const provider: EmbeddingProvider = {
  spaceId: space, dimension: embedding.length, maxInputsPerCall: 1, maxInputTokens: 4000,
  async embed(inputs, { purpose }) {
    calls++;
    assert.deepEqual(inputs, [instructions]);
    assert.equal(purpose, 'query');
    const { rowCount } = await owner.query(`SELECT 1 FROM rag.embedding_reservation r
      JOIN rag.embedding_attempt a USING(job_id)
      WHERE r.purpose='query' AND r.closed_at IS NULL AND a.state='started'`);
    assert.equal(rowCount, 1);
    return { vectors: [embedding], usage: { tokens: 1 } };
  },
};

async function seed(source: string, version: string, options: {
  count?: number; status?: 'published' | 'verified' | 'superseded'; pointer?: boolean; dot?: number;
  deletedSource?: boolean; deletedDoc?: boolean;
} = {}) {
  const { count = 1, status = 'published', pointer = true, dot = 0.6, deletedDoc, deletedSource } = options;
  const url = 'https://example.invalid/' + source;
  const doc = docId(source);
  const set = setId(source, version);
  await withTransaction(owner, async tx => {
    await tx.query(`INSERT INTO rag.source (source_id,kind,canonical_uri,license_kind,license_ref,deleted_at)
      VALUES ($1,'http',$2,'other','synthetic',CASE WHEN $3 THEN now() END) ON CONFLICT DO NOTHING`,
    [source, url, deletedSource ?? false]);
    await tx.query(`INSERT INTO rag.document (document_id,source_id,canonical_uri,title,deleted_at)
      VALUES ($1,$2,$3,'Resolução sintética',CASE WHEN $4 THEN now() END) ON CONFLICT DO NOTHING`,
    [doc, source, url, deletedDoc ?? false]);
    await tx.query(`INSERT INTO rag.document_version
      (version_id,document_id,content_sha256,final_uri,media_type,charset,byte_size,fetched_at)
      VALUES ($1,$2,$1,$3,'text/html','utf-8',200,$4)`,
    [versionId(source, version), doc, url + '/' + version, publicationDate]);
    await tx.query(`INSERT INTO rag.chunk_set
      (chunk_set_id,base_chunk_set_id,rendering_identity_version,version_id,document_id,
       pipeline_profile_id,pipeline_profile,normalized_text,normalized_sha256,effective_charset,chunk_count,total_byte_budget)
      VALUES ($1,$1,'rag:chunkset-rendered:v2',$2,$3,$1,'{}',$4,$1,'utf-8',$5,200)`,
    [set, versionId(source, version), doc, body, count]);
    for (let i = 0; i < count; i++) {
      const id = chunkId(set, i);
      const content = 'Cabeçalho\n---\n' + body;
      await tx.query(`INSERT INTO rag.chunk
        (chunk_id,chunk_set_id,ordinal,content,content_sha256,byte_count,char_start,char_end,heading_path,legal_unit_ids)
        VALUES ($1,$2,$3,$4,$5,$6,0,$7,ARRAY['Capítulo II'],ARRAY['synthetic:anexo1:art4:p1','synthetic:anexo1:art4'])`,
      [id, set, i, content, sha256(content), Buffer.byteLength(content), body.length]);
      const similarity = dot - i / 100;
      const values = [similarity, Math.sqrt(1 - similarity ** 2), ...embedding.slice(2)];
      await tx.query(`INSERT INTO rag.chunks_te3s_1536_v1 (vector_id,embedding,namespace,metadata)
        VALUES ($1,$2,'public',$3)`,
      [id, JSON.stringify(values), { chunk_id: id, chunk_set_id: set, document_id: doc }]);
    }
    await tx.query(`INSERT INTO rag.index_build (chunk_set_id,space_id,status,embedded_count)
      VALUES ($1,$2,$3,$4)`, [set, space, status, count]);
    if (pointer) await tx.query(`INSERT INTO rag.document_publication
      (document_id,space_id,chunk_set_id,version_fetched_at) VALUES ($1,$2,$3,$4)`,
    [doc, space, set, publicationDate]);
  });
}

const run = (options: {
  sourceIds?: string[]; documentIds?: string[]; topK?: number;
  mock?: EmbeddingProvider; store?: Parameters<typeof retrievePublishedChunks>[0]['vector'];
  onInvalidated?: (count: number) => void;
} = {}) => retrievePublishedChunks({
  vector: options.store ?? vector, provider: options.mock ?? provider,
  request: parseRetrievalRequest({ query: instructions, topK: options.topK,
    sourceIds: options.sourceIds, documentIds: options.documentIds })!,
  namespace: 'public', signal: new AbortController().signal, onInvalidated: options.onInvalidated,
});

test('published vectors are ranked and hydrated under the rag_app role', async () => {
  await seed(sourceId, 'v1', { count: 25 });
  await seed(sourceId, 'v0', { dot: 1, status: 'superseded', pointer: false });
  await seed('step-f-staged', 'v1', { dot: 1, status: 'verified' });
  await seed('step-f-deleted-source', 'v1', { dot: 1, deletedSource: true });
  await seed('step-f-deleted-doc', 'v1', { dot: 1, deletedDoc: true });
  await seed('step-f-antipode', 'v1', { dot: -1 });
  const set = setId(sourceId, 'v1');
  const id = chunkId(set, 0);
  await owner.query(`INSERT INTO rag.chunks_te3s_1536_v1 (vector_id,embedding,namespace,metadata)
    VALUES ($1,$2,'another_namespace',$3)`,
  [id, JSON.stringify(embedding), { chunk_id: id, chunk_set_id: set, document_id: docId(sourceId) }]);

  const store = { pool: vector.pool, query: (params: Parameters<typeof vector.query>[0]) => {
    assert.equal(params.namespace, 'public');
    assert.equal(params.topK, 40);
    return vector.query(params);
  } };
  const result = await run({ topK: 20, store, sourceIds: [
    sourceId, 'step-f-deleted-doc', 'step-f-deleted-source', 'step-f-staged',
  ] });
  assert.equal(result.spaceId, space);
  assert.equal(result.status, 'ok');
  assert.equal(result.results.length, 20);
  for (const [ordinal, item] of result.results.entries()) {
    assert.equal(item.chunkId, chunkId(set, ordinal));
    assert.equal(item.rank, ordinal + 1);
    assert.ok(Math.abs(item.score - (0.6 - ordinal / 100)) < 1e-6);
  }
  assert.deepEqual(result.results[0].citation, {
    sourceId, documentId: docId(sourceId), versionId: versionId(sourceId, 'v1'),
    title: 'Resolução sintética', articleIds: ['synthetic:anexo1:art4'],
    legalUnitIds: ['synthetic:anexo1:art4:p1', 'synthetic:anexo1:art4'],
    headingPath: ['Capítulo II'], locator: { charStart: 0, charEnd: body.length },
    url: 'https://example.invalid/' + sourceId + '/v1', fetchedAt: publicationDate,
  });
  assert.equal(result.results[0].text, body);
  const antipode = await run({ documentIds: [docId('step-f-antipode')] });
  assert.equal(antipode.results[0].score, -1);
  const { rows } = await owner.query<{
    status: string; purpose: string; held_tokens: number; batch_plan: string;
    state: string; attempt_number: number; closed: boolean;
  }>(`SELECT j.status, r.purpose, r.held_tokens::int, r.batch_plan::text,
    a.state, a.attempt_number, r.closed_at IS NOT NULL AS closed
    FROM rag.ingestion_job j JOIN rag.embedding_reservation r USING(job_id)
    JOIN rag.embedding_attempt a USING(job_id) WHERE j.kind='query'`);
  assert.equal(rows.length, 2);
  for (const row of rows) {
    assert.equal(row.status, 'succeeded');
    assert.equal(row.purpose, 'query');
    assert.equal(row.held_tokens, 1);
    assert.equal(row.state, 'succeeded');
    assert.equal(row.attempt_number, 1);
    assert.equal(row.closed, true);
    assert.ok(!row.batch_plan.includes(instructions));
  }
});

test('scope filters intersect and inactive space fails before dispatch', async () => {
  const priorCalls = calls;
  const noOverlap = await run({ sourceIds: [sourceId], documentIds: [docId('step-f-antipode')] });
  assert.deepEqual(noOverlap, { spaceId: space, status: 'empty', results: [] });
  await owner.query("UPDATE rag.embedding_space SET status='retiring' WHERE space_id=$1", [space]);
  try {
    await assert.rejects(run(), { code: 'EMBED_INVALID_SPACE' });
    assert.equal(calls, priorCalls);
  } finally {
    await owner.query("UPDATE rag.embedding_space SET status='active' WHERE space_id=$1", [space]);
  }
});

test('publication changes trigger one fresh search with the same query vector', async () => {
  await seed(sourceId, 'v2', { status: 'verified', pointer: false });
  let searches = 0;
  const invalidated: number[] = [];
  const priorCalls = calls;
  const store = { pool: vector.pool, query: async (params: Parameters<typeof vector.query>[0]) => {
    const candidates = await vector.query(params);
    if (++searches === 1) await withTransaction(owner, async tx => {
      await tx.query("UPDATE rag.index_build SET status='superseded' WHERE chunk_set_id=$1", [setId(sourceId, 'v1')]);
      await tx.query("UPDATE rag.index_build SET status='published' WHERE chunk_set_id=$1", [setId(sourceId, 'v2')]);
      await tx.query('UPDATE rag.document_publication SET chunk_set_id=$1 WHERE document_id=$2',
        [setId(sourceId, 'v2'), docId(sourceId)]);
    });
    return candidates;
  } };
  const result = await run({ sourceIds: [sourceId], topK: 3, store, onInvalidated: count => invalidated.push(count) });
  assert.equal(searches, 2);
  assert.deepEqual(invalidated, [6]);
  assert.equal(calls, priorCalls + 1);
  assert.deepEqual(result.results.map(row => row.citation.versionId), [versionId(sourceId, 'v2')]);
});

test('ambiguous OpenRouter failures retain exposure and overage blocks later query dispatch', async t => {
  const previous = process.env;
  process.env = { ...previous, OPENROUTER_API_KEY: 'synthetic-router', OPENAI_API_KEY: 'synthetic-openai' };
  t.after(() => { process.env = previous; });
  const fetch = t.mock.method(globalThis, 'fetch', async (_url: string) => new Response(null, { status: 503 }));
  const mock = createEmbeddingProvider({ provider: 'openrouter', allowPaidCalls: true });
  await assert.rejects(run({ sourceIds: [sourceId], mock }), { code: 'EMBED_CALL_LIMIT_REACHED' });
  assert.deepEqual(fetch.mock.calls.map(c => c.arguments[0]), ['https://openrouter.ai/api/v1/embeddings']);
  const before = calls;
  const { rows: [unresolved] } = await owner.query(`SELECT held_tokens::int, reserved_tokens, closed_at
    FROM rag.embedding_reservation r JOIN rag.embedding_attempt a USING(job_id,reserved_tokens)
    WHERE purpose='query' AND a.state='unknown'`);
  assert.equal(unresolved.held_tokens, unresolved.reserved_tokens);
  assert.ok(unresolved.closed_at);

  await assert.rejects(run({ sourceIds: [sourceId], mock: { ...provider, async embed() {
    calls++;
    return { vectors: [[]], usage: { tokens: 4001 } };
  } } }), { code: 'EMBED_RECONCILIATION_REQUIRED' });
  const { rows: [overage] } = await owner.query<{ attempt_id: string; held_tokens: number }>(`SELECT attempt_id, held_tokens::int
    FROM rag.embedding_reservation JOIN rag.embedding_attempt USING(job_id) WHERE state='overage' AND purpose='query'`);
  assert.equal(overage.held_tokens, 4001);
  await assert.rejects(run({ sourceIds: [sourceId] }), { code: 'EMBED_RECONCILIATION_REQUIRED' });
  assert.equal(calls, before + 1);
  await withTransaction(owner, tx => reconcileEmbeddingAttempt(tx, overage.attempt_id, 1));
});

test('the operator route authenticates then retrieves from PostgreSQL with a simulated provider', async () => {
  const token = 'local-retrieval-test-token-at-least-32-characters';
  const app = await createHonoServer(new Mastra({
    server: {
      auth: createServerAuth({ RAG_SERVER_API_TOKEN: token }),
      apiRoutes: [createRetrievalRoute(() => ({ vector, provider }))],
    },
  }));
  const post = (authorization?: string, body = { query: instructions, sourceIds: [sourceId] }) =>
    app.request('/internal/rag/retrieve', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(authorization ? { Authorization: authorization } : {}) },
      body: JSON.stringify(body),
    });
  const before = calls;
  assert.equal((await post()).status, 401);
  assert.equal((await post('Bearer invalid')).status, 401);
  assert.equal((await post('Bearer ' + token, { query: '', sourceIds: [] })).status, 400);
  assert.equal(calls, before);
  const authorized = await post('Bearer ' + token);
  assert.equal(authorized.status, 200);
  assert.equal(authorized.headers.get('cache-control'), 'no-store');
  const result = await authorized.json() as Awaited<ReturnType<typeof retrievePublishedChunks>>;
  assert.equal(result.results[0].citation.versionId, versionId(sourceId, 'v2'));
  assert.equal(result.results[0].text, body);
  assert.equal(calls, before + 1);
});

test('a query shares the ingestion daily budget and denies before a provider call', async () => {
  const before = calls;
  const snapshot = await readEmbeddingBudget(owner);
  const held = 250_000 - Number(snapshot.daily_tokens);
  assert.ok(held > 150_000);
  const jobs = [randomUUID(), randomUUID()];
  await withTransaction(owner, async tx => {
    for (const [i, id] of jobs.entries()) {
      const tokens = i === 0 ? 150_000 : held - 150_000;
      await tx.query("INSERT INTO rag.ingestion_job(job_id,idempotency_key,kind) VALUES($1,$2,'reindex')", [id, sha256(id)]);
      await tx.query(`INSERT INTO rag.embedding_reservation
        (job_id,purpose,model_id,space_id,utc_day,measured_tokens,reserved_tokens,estimated_micro_usd,batch_plan)
        VALUES($1,'ingestion','openai/text-embedding-3-small',$2,$3,$4,$4,1,'[{}]')`,
      [id, space, snapshot.utc_day, tokens]);
    }
  });
  try {
    await assert.rejects(run({ sourceIds: [sourceId] }), { code: 'EMBED_BUDGET_EXCEEDED' });
    assert.equal(calls, before);
  } finally {
    await owner.query('DELETE FROM rag.embedding_reservation WHERE job_id=ANY($1::uuid[])', [jobs]);
    await owner.query('DELETE FROM rag.ingestion_job WHERE job_id=ANY($1::uuid[])', [jobs]);
  }
});
