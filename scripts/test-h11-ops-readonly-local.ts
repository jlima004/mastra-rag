/**
 * Integration tests for a disposable PG17/PgVector fixture (direct or Supavisor session).
 * Only loopback connects are possible. The fixture uses a private synthetic CA and
 * the permanent rag.h11_r2_disposable marker, with DML granted to rag_app.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';
import { TLSSocket } from 'node:tls';
import { Client, type ClientConfig, type QueryConfig, type QueryResultRow } from 'pg';
import { prepareCatalog } from '../src/mastra/rag/ingestion/catalog.ts';
import type { Pool, Transaction } from '../src/mastra/rag/ingestion/database.ts';
import { upsertProjection } from '../src/mastra/rag/ingestion/projection.ts';
import { MVP_EXPERIMENTAL_CORPUS, validateMvpSnapshot } from '../src/mastra/rag/processing/mvp-corpus.ts';
import { SUPABASE_PROJECT_REF } from '../src/mastra/storage/supabase-config.ts';
import { RUNTIME_READONLY_PROBE_SQL } from '../src/mastra/storage/supabase-runtime-probe.ts';
import { runH11Command } from './h11-ops.ts';
import { BEGIN_H11_READONLY_SQL, VERIFY_H11_READONLY_SQL, type ReadonlyClientFactory } from './h11-ops-readonly.ts';

process.env.RAG_EMBEDDING_PROVIDER = 'openai';
delete process.env.OPENAI_API_KEY;
delete process.env.OPENAI_BASE_URL;

const port = Number(process.env.H11_LOCAL_PG_PORT);
const direct = process.env.H11_LOCAL_TRANSPORT === 'direct';
const session = process.env.H11_LOCAL_TRANSPORT === 'session';
const caPath = process.env.H11_LOCAL_CA_PATH;
const wrongCaPath = process.env.H11_LOCAL_WRONG_CA_PATH;
const snapshots = process.env.H11_SNAPSHOT_DIR;
if (!(direct || session) || !Number.isInteger(port) || port < 1024 || port > 65535 || !caPath || !wrongCaPath) {
  throw new Error('H11_DISPOSABLE_LOCAL_FIXTURE_REQUIRED');
}

const approvedHost = 'aws-0-sa-east-1.pooler.supabase.com';
const environment = {
  POSTGRES_CONNECTION_STRING:
    `postgresql://rag_app.${SUPABASE_PROJECT_REF}:e1-local-ci-only@${approvedHost}:5432/postgres?sslmode=verify-full`,
  H11_SUPABASE_PROJECT_REF: SUPABASE_PROJECT_REF,
  SUPABASE_CA_CERT_BASE64: readFileSync(caPath).toString('base64'),
};
const markerSql = "SELECT description FROM rag.h11_r2_disposable WHERE id = 1";
const boundaryStateSql = `
  SELECT pg_backend_pid() AS pid, current_setting('transaction_read_only') AS readonly,
    current_setting('transaction_isolation') AS isolation,
    current_user AS role, session_user AS session,
    (SELECT ssl FROM pg_stat_ssl WHERE pid = pg_backend_pid()) AS tls
`;

type Observations = { sql: string[]; ended: boolean; tlsPort?: number; tlsError?: string; sqlstate?: string };
type Control = { role?: string; begin?: string; localRole?: boolean; wrongHost?: boolean; disconnect?: boolean;
  observe?: (client: Client, sql: string) => Promise<void> };

function fixtureClient(config: ClientConfig, control: Control = {}) {
  const ssl = config.ssl;
  assert.ok(ssl && typeof ssl === 'object' && 'servername' in ssl);
  assert.equal(ssl.servername, approvedHost);
  assert.equal(ssl.rejectUnauthorized, true);
  return new Client({
    ...config, host: control.disconnect ? '/nonexistent-h11-disposable-postgres-socket' : '127.0.0.1', port,
    user: control.role ?? (direct ? 'rag_app' : config.user),
    ssl: control.wrongHost ? { ...ssl, servername: 'wrong-host.invalid' } : ssl,
  });
}

function factory(trace: Observations, control: Control = {}): ReadonlyClientFactory {
  return config => {
    const client = fixtureClient(config, control);
    return {
      connect: async () => {
        try {
          await client.connect();
          const { stream } = (client as unknown as { connection: { stream: unknown } }).connection;
          assert.ok(stream instanceof TLSSocket && stream.authorized);
          trace.tlsPort = stream.localPort;
        } catch (error) {
          trace.tlsError = (error as NodeJS.ErrnoException).code;
          throw error;
        }
      },
      query: async <Row>(sql: string, values?: unknown[]) => {
        trace.sql.push(sql);
        try {
          await control.observe?.(client, sql);
          const text = sql === BEGIN_H11_READONLY_SQL ? control.begin ?? sql : sql;
          const query: QueryConfig<unknown[]> & { queryMode: 'extended' } = { text, values, queryMode: 'extended' };
          const result = await client.query<Row & QueryResultRow>(query);
          if (sql === BEGIN_H11_READONLY_SQL && control.localRole) await client.query('SET LOCAL ROLE rag_app');
          return result;
        } catch (error) {
          trace.sqlstate = (error as NodeJS.ErrnoException).code;
          throw error;
        }
      },
      on: (event, listener) => client.on(event, listener),
      end: async () => {
        await client.end();
        trace.ended = true;
      },
    };
  };
}

function setup(control?: Control) {
  const trace: Observations = { sql: [], ended: false };
  return { trace, createClient: factory(trace, control) };
}

async function checkFixture(client: Client) {
  const result = await client.query(markerSql);
  assert.deepEqual(result.rows, [{ description: 'H11_R2_DISPOSABLE_FIXTURE' }]);
}

test('readiness, catalog and ledger stay protected on two concurrent physical clients and their successor', { timeout: 30_000 }, async () => {
  const pids: number[] = [];
  const socketPorts: number[] = [];
  let waiting = 0;
  let allowProgress!: () => void;
  const bothReady = new Promise<void>(resolve => { allowProgress = resolve; });
  const control: Control = {
    observe: async (client, sql) => {
      if (sql !== RUNTIME_READONLY_PROBE_SQL) return;
      const { rows: [state] } = await client.query(boundaryStateSql);
      assert.equal(state.role, 'rag_app');
      assert.equal(state.session, 'rag_app');
      assert.equal(state.readonly, 'on');
      assert.equal(state.isolation, 'repeatable read');
      // In session mode this observes the pooler's upstream leg, not its verified TLS listener.
      if (direct) assert.equal(state.tls, true);
      await checkFixture(client);
      pids.push(state.pid);
      if (++waiting === 2) allowProgress();
      await bothReady;
    },
  };
  const invoke = async () => {
    const { trace, createClient } = setup(control);
    const result = await runH11Command(['preflight'], { environment, createClient });
    assert.ok('catalogCompatible' in result);
    assert.equal(result.catalogCompatible, true);
    assert.equal(result.durableControlsPresent, true);
    assert.equal(result.spaceStatus, 'building');
    assert.deepEqual(result.attempts, { ambiguous: false, overage: false });
    assert.deepEqual(trace.sql.slice(0, 2), [BEGIN_H11_READONLY_SQL, VERIFY_H11_READONLY_SQL]);
    assert.ok(trace.sql.includes(RUNTIME_READONLY_PROBE_SQL));
    assert.equal(trace.sql.at(-1), 'COMMIT');
    assert.equal(trace.ended, true);
    assert.ok(trace.tlsPort);
    socketPorts.push(trace.tlsPort);
  };
  await Promise.all([invoke(), invoke()]).finally(allowProgress);
  assert.notEqual(pids[0], pids[1]);
  await invoke();
  assert.equal(pids.length, 3);
  assert.equal(new Set(socketPorts).size, 3);
  if (direct) {
    assert.equal(new Set(pids).size, 3);
    const observer = new Client({ host: '127.0.0.1', port, user: 'rag_app', password: 'e1-local-ci-only',
      database: 'postgres', ssl: { ca: readFileSync(caPath), rejectUnauthorized: true, servername: approvedHost } });
    await observer.connect();
    try {
      await checkFixture(observer);
      let remaining = pids.length;
      for (let attempt = 0; remaining > 0 && attempt < 10; attempt++) {
        const { rows: [row] } = await observer.query<{ count: number }>(
          'SELECT count(*)::int FROM pg_stat_activity WHERE pid = ANY($1)', [pids],
        );
        remaining = row.count;
        if (remaining) await delay(25);
      }
      assert.equal(remaining, 0);
    } finally {
      await observer.end();
    }
  }
});

test('persisted read-only table rejects INSERT, UPDATE and DELETE with SQLSTATE 25006', async () => {
  for (const dml of [
    "INSERT INTO rag.h11_r2_disposable VALUES (2,'must not remain')",
    "UPDATE rag.h11_r2_disposable SET description='must not remain' WHERE id=1",
    'DELETE FROM rag.h11_r2_disposable WHERE id=1',
  ]) {
    const { trace, createClient } = setup({
      observe: async (client, sql) => {
        if (sql === RUNTIME_READONLY_PROBE_SQL) {
          await checkFixture(client);
          await client.query(dml);
        }
      },
    });
    await assert.rejects(runH11Command(['preflight'], { environment, createClient }), /H11_OPERATION_FAILED/);
    assert.equal(trace.sqlstate, '25006');
    assert.equal(trace.sql.at(-1), 'ROLLBACK');
    assert.equal(trace.ended, true);
  }
  const { createClient } = setup({
    observe: async (client, sql) => {
      if (sql === RUNTIME_READONLY_PROBE_SQL) {
        const { rows } = await client.query('SELECT * FROM rag.h11_r2_disposable ORDER BY id');
        assert.deepEqual(rows, [{ id: 1, description: 'H11_R2_DISPOSABLE_FIXTURE' }]);
      }
    },
  });
  await runH11Command(['preflight'], { environment, createClient });
});

test('real server identity or transaction mismatches fail before readiness or domain reads', async () => {
  const variants: Control[] = [
    { begin: 'BEGIN ISOLATION LEVEL REPEATABLE READ READ WRITE' },
    { begin: 'BEGIN ISOLATION LEVEL READ COMMITTED READ ONLY' },
  ];
  if (direct) variants.push({ role: 'h11_control' }, { role: 'h11_control', localRole: true });
  for (const control of variants) {
    const { trace, createClient } = setup(control);
    await assert.rejects(runH11Command(['preflight'], { environment, createClient }), /H11_READONLY_TRANSACTION_UNVERIFIED/);
    assert.deepEqual(trace.sql, [BEGIN_H11_READONLY_SQL, VERIFY_H11_READONLY_SQL, 'ROLLBACK']);
    assert.equal(trace.ended, true);
  }
});

test('canonical target, TLS hostname, CA, and connection failures precede all SQL', async () => {
  const wrongCa = readFileSync(wrongCaPath).toString('base64');
  for (const variant of [
    { env: { ...environment, POSTGRES_CONNECTION_STRING: environment.POSTGRES_CONNECTION_STRING.replace(approvedHost, 'wrong.invalid') },
      expected: /configured Supabase project/ },
    { env: { ...environment, SUPABASE_CA_CERT_BASE64: '' }, expected: /H11_HOSTED_TARGET_NOT_CONFIRMED/ },
    { env: { ...environment, SUPABASE_CA_CERT_BASE64: wrongCa }, expected: /H11_READONLY_CONNECT_FAILED/,
      tlsError: 'UNABLE_TO_VERIFY_LEAF_SIGNATURE' },
    { control: { wrongHost: true }, expected: /H11_READONLY_CONNECT_FAILED/, tlsError: 'ERR_TLS_CERT_ALTNAME_INVALID' },
    { control: { disconnect: true }, expected: /H11_READONLY_CONNECT_FAILED/ },
  ]) {
    const { trace, createClient } = setup(variant.control);
    await assert.rejects(runH11Command(['preflight'], { environment: variant.env ?? environment, createClient }), variant.expected);
    assert.deepEqual(trace.sql, []);
    if (variant.tlsError) assert.equal(trace.tlsError, variant.tlsError);
  }
});

test('real statement timeout rolls back and discards the dedicated client', async () => {
  const { trace, createClient } = setup({
    observe: async (client, sql) => {
      if (sql !== RUNTIME_READONLY_PROBE_SQL) return;
      const { rows } = await client.query('SHOW statement_timeout');
      assert.deepEqual(rows, [{ statement_timeout: '15s' }]);
      await client.query("SET LOCAL statement_timeout = '50ms'");
      await client.query('SELECT pg_sleep(1)');
    },
  });
  await assert.rejects(runH11Command(['preflight'], { environment, createClient }), /H11_OPERATION_FAILED/);
  assert.equal(trace.sqlstate, '57014');
  assert.equal(trace.sql.at(-1), 'ROLLBACK');
  assert.equal(trace.ended, true);
});

test('pinned corpus dry-run uses the protected boundary and preserves aggregate counts', { skip: !snapshots }, async () => {
  assert.ok(snapshots);
  const { trace, createClient } = setup();
  const result = await runH11Command(['dry-run', snapshots], { environment, createClient });
  assert.ok('documents' in result);
  assert.deepEqual(result.documents.map(document => [
    document.sourceId, document.chunks, document.measuredTokens,
    document.initialReservationTokens, document.initialBatches, document.operationalCallLimit,
  ]), [
    ['br-anpd-res-15-2024', 40, 9863, 39452, 1, 1],
    ['br-anpd-res-18-2024', 25, 5034, 20136, 1, 1],
    ['br-planalto-lei-13709-2018', 139, 28976, 109133, 2, 2],
  ]);
  assert.ok(result.documents.every(document => document.blocked.length === 0));
  assert.deepEqual(trace.sql.slice(0, 2), [BEGIN_H11_READONLY_SQL, VERIFY_H11_READONLY_SQL]);
  assert.equal(trace.sql.at(-1), 'COMMIT');
  assert.equal(trace.ended, true);
});

test('execute publishes both approved documents through E2 and rejects partial plans before dispatch', {
  skip: !direct || !snapshots || process.env.H11_LOCAL_TEST_EXECUTE !== '1',
}, async t => {
  assert.ok(snapshots);
  const { PgVector } = await import('@mastra/pg');
  const ssl = { ca: readFileSync(caPath, 'utf8'), rejectUnauthorized: true, servername: approvedHost };
  const fixture = { host: '127.0.0.1', port, password: 'e1-local-ci-only', database: 'postgres', ssl };
  const owner = new Client({ ...fixture, user: 'postgres' });
  await owner.connect();
  t.after(() => owner.end());
  await checkFixture(owner);
  const space = await owner.query("UPDATE rag.embedding_space SET status='active' WHERE status='building' RETURNING space_id");
  assert.deepEqual(space.rows, [{ space_id: 'chunks_te3s_1536_v1' }]);

  const approvals = [
    { sourceId: 'br-anpd-res-18-2024', chunks: 25, tokens: 5034, reserved: 20136 },
    { sourceId: 'br-anpd-res-15-2024', chunks: 40, tokens: 9863, reserved: 39452 },
  ];
  let approved = approvals[0];
  const transport = t.mock.method(globalThis, 'fetch', async (url: string, request: RequestInit) => {
    assert.equal(url, 'https://api.openai.com/v1/embeddings');
    assert.equal(request.redirect, 'error');
    assert.equal(new Headers(request.headers).get('authorization'), 'Bearer h11-r2-synthetic-local-key');
    const body = await new Response(request.body).json();
    assert.equal(body.input.length, approved.chunks);
    assert.equal(body.dimensions, 1536);
    const { rows } = await owner.query(`
      SELECT a.state, a.reserved_tokens, r.reserved_tokens AS reservation_tokens
        FROM rag.embedding_attempt a JOIN rag.embedding_reservation r USING (job_id)
        JOIN rag.ingestion_job j USING (job_id)
        WHERE j.source_id=$1
    `, [approved.sourceId]);
    assert.deepEqual(rows, [{ state: 'started', reserved_tokens: approved.tokens, reservation_tokens: approved.reserved }]);
    return Response.json({
      object: 'list', model: 'text-embedding-3-small',
      usage: { prompt_tokens: approved.tokens, total_tokens: approved.tokens },
      data: Array.from({ length: approved.chunks }, (_, index) => ({
        object: 'embedding', index, embedding: Array(1536).fill(approved.chunks),
      })),
    });
  });
  process.env.OPENAI_API_KEY = 'h11-r2-synthetic-local-key';
  t.after(() => { delete process.env.OPENAI_API_KEY; });

  const sql: string[] = [];
  function traceQuery(db: Transaction): Transaction['query'] {
    return (statement, values) => {
      sql.push(statement);
      return db.query(statement, values);
    };
  }
  const createVectorStore = () => {
    const vector = new PgVector({
      id: 'h11-r2-disposable-execute', connectionString: 'postgresql://rag_app:e1-local-ci-only@127.0.0.1:' + port + '/postgres',
      schemaName: 'rag', disableInit: true, ssl, max: 2,
    });
    const pgPool: Pool = vector.pool;
    const pool: Pool = {
      query: traceQuery(pgPool),
      connect: async () => {
        const client = await pgPool.connect();
        return { query: traceQuery(client), release: destroy => client.release(destroy) };
      },
      end: () => pgPool.end(),
    };
    return { pool };
  };

  const options = { environment, createVectorStore, createClient: () => assert.fail('execute opened a read-only client') };
  const args = (sourceId: string) => ['execute', sourceId, snapshots, '--confirm-paid-openai', '--max-provider-calls=1'];
  const pin15 = MVP_EXPERIMENTAL_CORPUS.snapshots.find(pin => pin.sourceId === approvals[1].sourceId);
  assert.ok(pin15);
  const catalog15 = prepareCatalog(validateMvpSnapshot(snapshots, pin15));
  const partialChunkId = catalog15.chunks[0].chunk_id;
  await upsertProjection(owner, catalog15, [{ chunkId: partialChunkId }], [Array(1536).fill(1)]);
  const partial = await runH11Command(['dry-run', snapshots], { environment, createClient: setup().createClient });
  assert.ok('documents' in partial);
  const preview15 = partial.documents.find(doc => doc.sourceId === pin15.sourceId);
  assert.ok(preview15);
  assert.equal(preview15.missingChunks, 39);
  assert.equal(preview15.admission, 'blocked');
  assert.deepEqual(preview15.blocked, ['H11_PLAN_MISMATCH']);
  await assert.rejects(runH11Command(args(pin15.sourceId), options), { message: 'H11_EXECUTION_PREFLIGHT_BLOCKED' });
  assert.equal(transport.mock.callCount(), 0);
  await owner.query("DELETE FROM rag.chunks_te3s_1536_v1 WHERE namespace='public' AND vector_id=$1", [partialChunkId]);

  sql.length = 0;
  for (const plan of approvals) {
    approved = plan;
    const callsBefore = transport.mock.callCount();
    const result = await runH11Command(args(plan.sourceId), options);
    assert.ok('outcome' in result);
    assert.equal(result.outcome, 'published');
    assert.equal(transport.mock.callCount(), callsBefore + 1);
    const replay = await runH11Command(args(plan.sourceId), options);
    assert.ok('outcome' in replay);
    assert.equal(replay.outcome, 'no_op');
    assert.equal(transport.mock.callCount(), callsBefore + 1);
  }
  // Trace explicit CLI and ingestion SQL after PgVector constructs its pool.
  assert.equal(sql[0], RUNTIME_READONLY_PROBE_SQL);
  assert.ok(sql.includes('BEGIN ISOLATION LEVEL READ COMMITTED'));
  assert.ok(sql.some(statement => /INSERT INTO rag.embedding_reservation/i.test(statement)));
  assert.ok(sql.some(statement => /INSERT INTO rag.embedding_attempt/i.test(statement)));
  assert.ok(sql.some(statement => /INSERT INTO rag.document_publication/i.test(statement)));
  assert.ok(!sql.includes(BEGIN_H11_READONLY_SQL));
  const { rows } = await owner.query(`
    SELECT (SELECT count(*)::int FROM rag.embedding_attempt) AS attempts,
           (SELECT count(*)::int FROM rag.document_publication) AS publications,
           (SELECT count(*)::int FROM rag.chunks_te3s_1536_v1) AS vectors,
           (SELECT count(*)::int FROM rag.chunks_te3s_1536_v1 WHERE (embedding::real[])[1] = 25) AS vectors18,
           (SELECT count(*)::int FROM rag.chunks_te3s_1536_v1 WHERE (embedding::real[])[1] = 40) AS vectors15
  `);
  assert.deepEqual(rows, [{ attempts: 2, publications: 2, vectors: 65, vectors18: 25, vectors15: 40 }]);
});
