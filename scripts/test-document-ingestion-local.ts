import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { RequestContext } from '@mastra/core/request-context';
import { RAG_OPERATOR_ID } from '../src/mastra/security/server-auth.ts';
import { listKnownDocuments } from '../src/mastra/rag/ingestion/documents.ts';
import { createFakeEmbeddingProvider } from '../src/mastra/rag/ingestion/fake-provider.ts';
import { approvedSnapshot } from '../src/mastra/rag/ingestion/h11.ts';
import { createDocumentIngestionWorkflow } from '../src/mastra/rag/ingestion/workflow.ts';
import { openE2LocalPool } from './e2-local.ts';

const res15 = 'br-anpd-res-15-2024';
const res18 = 'br-anpd-res-18-2024';

test('Step N against disposable PostgreSQL 17 and the frozen snapshots', { timeout: 60_000 }, async t => {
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
  let enteredProvider!: () => void;
  let releaseProvider!: () => void;
  const entered = new Promise<void>(resolve => { enteredProvider = resolve; });
  const released = new Promise<void>(resolve => { releaseProvider = resolve; });
  const fake = createFakeEmbeddingProvider(async call => {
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

  await t.test('preview validates both plans without writing or calling the provider', async () => {
    for (const [sourceId, chunks, tokens] of [[res15, 40, 9863], [res18, 25, 5034]] as const) {
      const run = await preview(sourceId);
      assert.equal(run.status, 'success');
      assert.equal(run.result.outcome, 'preview');
      assert.equal(run.result.plan.chunks, chunks);
      assert.equal(run.result.plan.measuredTokens, tokens);
      assert.equal(run.result.plan.batches, 1);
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
    assert.deepEqual((await listKnownDocuments(pool)).map(item => item.snapshotAvailable), [false, false]);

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
    [['published', 40, 40, 'succeeded', false], ['published', 25, 25, 'succeeded', false]]);
    assert.ok(catalog.every(item => item.currentVersionId && item.publishedAt));
  });

  await t.test('ambiguous provider failure stays in the ledger and cannot be replayed', async () => {
    // Clear only the initially empty, identity-checked disposable test DB
    // to exercise a first publication failure after the successful case.
    await owner.query('TRUNCATE rag.source, rag.document, rag.ingestion_job, rag.chunks_te3s_1536_v1 CASCADE');
    assert.deepEqual(await counts(), empty);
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
    assert.equal(fake.calls(), 3);
    assert.deepEqual((await owner.query('SELECT state FROM rag.embedding_attempt')).rows, [{ state: 'unknown' }]);
    await owner.query('TRUNCATE rag.source, rag.document, rag.ingestion_job, rag.chunks_te3s_1536_v1 CASCADE');
    assert.deepEqual(await counts(), empty);
  });
});
