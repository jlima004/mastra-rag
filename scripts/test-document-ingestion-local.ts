import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { RequestContext } from '@mastra/core/request-context';
import { RAG_OPERATOR_ID } from '../src/mastra/security/server-auth.ts';
import { listKnownDocuments } from '../src/mastra/rag/ingestion/documents.ts';
import { createFakeEmbeddingProvider } from '../src/mastra/rag/ingestion/fake-provider.ts';
import { approvedSnapshot } from '../src/mastra/rag/ingestion/h11.ts';
import { createDocumentIngestionWorkflow } from '../src/mastra/rag/ingestion/workflow.ts';
import { prepareCatalog } from '../src/mastra/rag/ingestion/catalog.ts';
import { LGPD_SNAPSHOT_URI, LGPD_SOURCE_ID } from '../src/mastra/rag/processing/lgpd.ts';
import { validateMvpSnapshot } from '../src/mastra/rag/processing/mvp-corpus.ts';
import { openE2LocalPool } from './e2-local.ts';

const res15 = 'br-anpd-res-15-2024';
const res18 = 'br-anpd-res-18-2024';

test('document-ingestion against disposable PostgreSQL 17 and the frozen snapshots', { timeout: 60_000 }, async t => {
  const directory = process.env.RAG_DOCUMENT_SNAPSHOT_DIR;
  assert.ok(directory, 'RAG_DOCUMENT_SNAPSHOT_DIR_REQUIRED');
  const pool = await openE2LocalPool();
  t.after(() => pool.end());
  const owner = await openE2LocalPool('owner');
  t.after(() => owner.end());

  const counts = async () => (await owner.query(`
    SELECT (SELECT count(*)::int FROM rag.source) AS sources,
      (SELECT count(*)::int FROM rag.document) AS documents,
      (SELECT count(*)::int FROM rag.document_version) AS versions,
      (SELECT count(*)::int FROM rag.chunk_set) AS sets,
      (SELECT count(*)::int FROM rag.chunk) AS chunks,
      (SELECT count(*)::int FROM rag.index_build) AS builds,
      (SELECT count(*)::int FROM rag.ingestion_job) AS jobs,
      (SELECT count(*)::int FROM rag.embedding_reservation) AS reservations,
      (SELECT count(*)::int FROM rag.embedding_attempt) AS attempts,
      (SELECT count(*)::int FROM rag.document_publication) AS publications,
      (SELECT count(*)::int FROM rag.chunks_te3s_1536_v1) AS vectors
  `)).rows[0];
  const empty = await counts();
  assert.ok(Object.values(empty).every(value => value === 0), 'STEP_N_REQUIRES_EMPTY_DISPOSABLE_CATALOG');

  let snapshots: string | undefined = directory;
  let enabled = false;
  let fail = false;
  let onDispatch: ((call: number) => Promise<'ok' | '429'>) | undefined;
  let enteredProvider!: () => void;
  let releaseProvider!: () => void;
  const entered = new Promise<void>(resolve => { enteredProvider = resolve; });
  const released = new Promise<void>(resolve => { releaseProvider = resolve; });
  const fake = createFakeEmbeddingProvider(async call => {
    if (onDispatch) return onDispatch(call);
    if (fail) return 'timeout';
    if (call === 1) {
      enteredProvider();
      await released;
    }
    return 'ok';
  });
  const workflow = createDocumentIngestionWorkflow({
    getPool: () => pool,
    getDirectory: () => snapshots,
    executionEnabled: () => enabled,
    provider: { planning: fake.provider, forExecution: () => fake.provider, assertTransport() {}, hasCredential: () => true },
  });
  const confirm = 'confirm-document-ingestion' as const;
  async function start(inputData: { sourceId: string; mode: 'preview' | 'execute'; confirmation?: typeof confirm }, auth = true) {
    const context = new RequestContext();
    if (auth) context.set('user', { id: RAG_OPERATOR_ID, role: 'admin' });
    return (await workflow.createRun()).start({ inputData, requestContext: context });
  }
  const preview = (sourceId: string) => start({ sourceId, mode: 'preview' });
  const execute = (sourceId: string) => start({ sourceId, mode: 'execute', confirmation: confirm });

  await t.test('preview validates all plans without writing or calling the provider', async () => {
    for (const [sourceId, chunks, tokens, reservation, batches] of [
      [res15, 40, 9863, 39452, 1], [res18, 25, 5034, 20136, 1],
      [LGPD_SOURCE_ID, 139, 28976, 109133, 2],
    ] as const) {
      const run = await preview(sourceId);
      assert.equal(run.status, 'success');
      assert.equal(run.result.outcome, 'preview');
      assert.equal(run.result.plan.chunks, chunks);
      assert.equal(run.result.plan.measuredTokens, tokens);
      assert.equal(run.result.plan.reservationTokens, reservation);
      assert.equal(run.result.plan.batches, batches);
      assert.equal(run.result.plan.maxProviderCalls, batches);
      assert.equal(run.result.frozenVersionId, approvedSnapshot(sourceId).documentVersionId);
      assert.equal(run.result.snapshotSource, approvedSnapshot(sourceId).acquiredUri);
      assert.equal(run.result.publicationBeforeExecution.missingChunks, chunks);
      assert.equal(Object.values(run.steps).filter(step => step.status === 'success').length, 6);
      assert.doesNotMatch(JSON.stringify(run), /\.receipt\.json|\.source\.html|normalized_text/);
    }
    assert.deepEqual(await counts(), empty);
    assert.equal(fake.calls(), 0);
  });

  await t.test('rejects missing authorization, disabled execution, unknown sources and divergent snapshots', async () => {
    await assert.rejects(start({ sourceId: res15, mode: 'preview' }, false), /INGESTION_OPERATOR_REQUIRED/);
    await assert.rejects(execute(res15), /EMBED_PAID_NOT_AUTHORIZED/);
    enabled = true;
    await assert.rejects(start({ sourceId: res15, mode: 'execute' }), /EMBED_PAID_NOT_AUTHORIZED/);
    const override = { sourceId: res15, mode: 'execute', confirmation: confirm, maxProviderCalls: 9 } as const;
    await assert.rejects(start(override), /maxProviderCalls/);
    const unknown = await preview('unknown-source');
    assert.equal(unknown.status, 'failed');
    assert.equal(unknown.steps['validate-source']?.status, 'failed');
    assert.match(JSON.stringify(unknown), /H11_SOURCE_UNAUTHORIZED/);

    snapshots = undefined;
    assert.match(JSON.stringify(await preview(res15)), /SNAPSHOT_UNAVAILABLE/);
    assert.deepEqual((await listKnownDocuments(pool)).map(item => item.snapshotAvailable), [false, false, false]);

    const divergent = await mkdtemp(join(tmpdir(), 'step-n-divergent-'));
    try {
      snapshots = divergent;
      const pin = approvedSnapshot(res15);
      for (const extension of ['.receipt.json', '.source.html']) {
        await writeFile(join(divergent, pin.sourceId + '-' + pin.rawSha256 + extension), '{}', { mode: 0o600 });
      }
      const mismatch = await execute(res15);
      assert.equal(mismatch.status, 'failed');
      assert.match(JSON.stringify(mismatch), /MVP_QUARANTINE_PAIR_INVALID/);
    } finally {
      snapshots = directory;
      await rm(divergent, { recursive: true });
    }
    assert.deepEqual(await counts(), empty);
    assert.equal(fake.calls(), 0);
  });

  await t.test('concurrent runs dispatch once and both documents publish with an idempotent replay', async () => {
    const winner = execute(res15);
    try {
      await Promise.race([entered, winner.then(() => assert.fail('first dispatch did not start'))]);
      const concurrent = await execute(res15);
      assert.equal(concurrent.status, 'failed');
      assert.match(JSON.stringify(concurrent), /H11_JOB_RUNNING|H11_EXECUTION_PREFLIGHT_BLOCKED|E2_JOB_BUSY/);
    } finally {
      releaseProvider();
    }
    const first = await winner;
    assert.equal(first.status, 'success');
    assert.equal(first.result.outcome, 'published');
    const second = await execute(res18);
    assert.equal(second.status, 'success');
    assert.equal(second.result.outcome, 'published');
    assert.equal(fake.calls(), 2);

    for (const sourceId of [res15, res18]) {
      const replay = await execute(sourceId);
      assert.equal(replay.status, 'success');
      assert.equal(replay.result.outcome, 'no_op');
    }
    assert.equal(fake.calls(), 2);
    const catalog = await listKnownDocuments(pool);
    assert.deepEqual(catalog.map(item => [item.publicationStatus, item.publishedChunks, item.publishedVectors,
      item.lastIngestionJob?.status, item.snapshotAvailable]),
    [['published', 40, 40, 'succeeded', false], ['published', 25, 25, 'succeeded', false],
      ['unpublished', 0, 0, undefined, false]]);
    assert.ok(catalog.slice(0, 2).every(item => item.currentVersionId && item.publishedAt));
  });

  async function lgpdInCatalog() {
    const item = (await listKnownDocuments(pool, directory)).find(item => item.sourceId === LGPD_SOURCE_ID);
    assert.ok(item);
    assert.equal(item.snapshotSource, LGPD_SNAPSHOT_URI);
    assert.equal(item.snapshotAvailable, true);
    return item;
  }

  await t.test('LGPD becomes visible atomically after two simulated batches and replays without dispatch', async () => {
    assert.equal((await lgpdInCatalog()).publicationStatus, 'unpublished');
    const callsBefore = fake.calls();
    let observedBetweenBatches = false;
    onDispatch = async call => {
      if (call === callsBefore + 2) {
        const intermediate = await lgpdInCatalog();
        assert.equal(intermediate.publicationStatus, 'unpublished');
        assert.equal(intermediate.publishedVectors, 0);
        assert.equal((await counts()).vectors, 65 + 128);
        observedBetweenBatches = true;
      }
      return 'ok';
    };
    const run = await execute(LGPD_SOURCE_ID);
    onDispatch = undefined;
    assert.equal(run.status, 'success');
    assert.equal(run.result.outcome, 'published');
    assert.equal(observedBetweenBatches, true);
    assert.equal(fake.calls(), callsBefore + 2);
    const item = await lgpdInCatalog();
    assert.equal(item.publicationStatus, 'published');
    assert.equal(item.publishedVectors, 139);
    assert.equal(item.publishedChunks, 139);
    const pin = approvedSnapshot(LGPD_SOURCE_ID);
    assert.equal(item.currentVersionId, pin.documentVersionId);
    const { rows: [version] } = await owner.query(
      'SELECT content_sha256, final_uri FROM rag.document_version WHERE version_id=$1', [pin.documentVersionId]);
    assert.deepEqual(version, { content_sha256: pin.rawSha256, final_uri: LGPD_SNAPSHOT_URI });
    const { rows: ledger } = await owner.query(`
      SELECT batch_index, attempt_number, state, reported_tokens
      FROM rag.embedding_attempt WHERE job_id=$1 ORDER BY batch_index
    `, [run.result.jobId]);
    assert.deepEqual(ledger, [
      { batch_index: 0, attempt_number: 1, state: 'succeeded', reported_tokens: '26719' },
      { batch_index: 1, attempt_number: 1, state: 'succeeded', reported_tokens: '2257' },
    ]);
    const replay = await execute(LGPD_SOURCE_ID);
    assert.equal(replay.status, 'success');
    assert.equal(replay.result.outcome, 'no_op');
    assert.equal(replay.result.chunkSetId, run.result.chunkSetId);
    assert.equal(fake.calls(), callsBefore + 2);
  });

  await t.test('gold-v3 references articles present in the frozen, rendered corpus', async () => {
    const articles = new Map<string, string>();
    for (const sourceId of [res15, res18, LGPD_SOURCE_ID]) {
      const input = validateMvpSnapshot(directory, approvedSnapshot(sourceId));
      const renderedIds = new Set(prepareCatalog(input).chunks.flatMap(chunk => chunk.legal_unit_ids));
      for (const block of input.normalized.blocks) {
        if (block.kind === 'article' && renderedIds.has(block.locator)) articles.set(block.locator, sourceId);
      }
    }
    const gold = await readFile(new URL('../eval/retrieval/gold-v3.jsonl', import.meta.url), 'utf8');
    for (const line of gold.trim().split('\n')) {
      const entry = JSON.parse(line);
      const expected = Object.keys(entry.gold);
      const sources = new Set(expected.map(article => articles.get(article)));
      assert.deepEqual(sources, new Set(entry.expected_documents), entry.id);
      for (const point of entry.essential_points) assert.ok(expected.includes(point.article), entry.id);
    }
  });

  await t.test('ambiguous provider failure stays in the ledger and cannot be replayed', async () => {
    // Clear only the initially empty, identity-checked disposable test DB
    // to exercise a first publication failure after the successful case.
    await owner.query('TRUNCATE rag.source, rag.document, rag.ingestion_job, rag.chunks_te3s_1536_v1 CASCADE');
    assert.deepEqual(await counts(), empty);
    const callsBefore = fake.calls();
    fail = true;
    const failed = await execute(res18);
    assert.equal(failed.status, 'failed');
    assert.match(JSON.stringify(failed), /EMBED_PROVIDER_FAILURE|EMBED_ABORTED/);
    assert.deepEqual(await counts(), {
      ...empty, sources: 1, documents: 1, versions: 1, sets: 1, chunks: 25, builds: 1, jobs: 1, reservations: 1, attempts: 1,
    });
    const [, document] = await listKnownDocuments(pool, directory);
    assert.equal(document.publicationStatus, 'unpublished');
    assert.equal(document.lastIngestionJob?.status, 'failed');
    assert.match(document.lastIngestionJob?.failureCode ?? '', /^EMBED_/);
    assert.match(JSON.stringify(await preview(res18)), /EMBED_RECONCILIATION_REQUIRED/);
    assert.equal((await execute(res18)).status, 'failed');
    assert.equal(fake.calls(), callsBefore + 1);
    assert.deepEqual((await owner.query('SELECT state FROM rag.embedding_attempt')).rows, [{ state: 'unknown' }]);
    await owner.query('TRUNCATE rag.source, rag.document, rag.ingestion_job, rag.chunks_te3s_1536_v1 CASCADE');
    assert.deepEqual(await counts(), empty);
  });

  await t.test('a first-batch 429 on LGPD stops before any retry or second dispatch', async () => {
    const callsBefore = fake.calls();
    onDispatch = async () => '429';
    const failed = await execute(LGPD_SOURCE_ID);
    assert.equal(failed.status, 'failed');
    assert.match(JSON.stringify(failed), /EMBED_CALL_LIMIT_REACHED/);
    assert.equal(fake.calls(), callsBefore + 1);
    assert.equal((await lgpdInCatalog()).publicationStatus, 'unpublished');
    assert.deepEqual((await owner.query(
      'SELECT batch_index, attempt_number, state FROM rag.embedding_attempt')).rows,
    [{ batch_index: 0, attempt_number: 1, state: 'unknown' }]);
    assert.match(JSON.stringify(await preview(LGPD_SOURCE_ID)), /EMBED_RECONCILIATION_REQUIRED/);
    assert.equal((await execute(LGPD_SOURCE_ID)).status, 'failed');
    assert.equal(fake.calls(), callsBefore + 1);
    await owner.query('TRUNCATE rag.source, rag.document, rag.ingestion_job, rag.chunks_te3s_1536_v1 CASCADE');
    assert.deepEqual(await counts(), empty);
  });
});
