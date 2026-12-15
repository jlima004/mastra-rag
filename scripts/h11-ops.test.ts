import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { rootCertificates } from 'node:tls';
import { fileURLToPath } from 'node:url';
import { documentId, sha256 } from '../src/mastra/rag/contracts/ids.ts';
import type { SourceManifestEntry } from '../src/mastra/rag/contracts/types.ts';
import type { ValidatedIngestionInput } from '../src/mastra/rag/ingestion/catalog.ts';
import type { Transaction } from '../src/mastra/rag/ingestion/database.ts';
import { DOU_EXTRACTOR_CANDIDATE } from '../src/mastra/rag/processing/dou-html.ts';
import { normalizeLegalBlocks } from '../src/mastra/rag/processing/legal.ts';
import { LGPD_EXTRACTOR, LGPD_SOURCE_ID } from '../src/mastra/rag/processing/lgpd.ts';
import type { MvpSnapshotPin } from '../src/mastra/rag/processing/mvp-corpus.ts';
import { SUPABASE_PROJECT_REF } from '../src/mastra/storage/supabase-config.ts';
import { RUNTIME_READONLY_PROBE_SQL } from '../src/mastra/storage/supabase-runtime-probe.ts';
import {
  BEGIN_H11_READONLY_SQL, VERIFY_H11_READONLY_SQL, withH11ReadonlyClient, type ReadonlyClient,
} from './h11-ops-readonly.ts';
import { parseH11Command, runH11Command } from './h11-ops.ts';

const script = fileURLToPath(new URL('./h11-ops.ts', import.meta.url));
const hostname = 'aws-0-sa-east-1.pooler.supabase.com';
const credentialMarker = 'synthetic-password-marker';
const environment = {
  H11_SUPABASE_PROJECT_REF: SUPABASE_PROJECT_REF,
  SUPABASE_CA_CERT_BASE64: Buffer.from(rootCertificates[0]).toString('base64'),
  POSTGRES_CONNECTION_STRING:
    `postgresql://rag_app.${SUPABASE_PROJECT_REF}:${credentialMarker}@${hostname}:5432/postgres?sslmode=verify-full`,
};

// The test runner isolates this file in its own process.
process.env.RAG_EMBEDDING_PROVIDER = 'openai';
delete process.env.OPENAI_API_KEY;

const command = [
  'execute', 'br-anpd-res-18-2024', '/private/example',
  '--confirm-paid-openai', '--max-provider-calls=1',
];

test('H11 CLI requires an approved source, the paid confirmation and the one-call cap', () => {
  for (const sourceId of ['br-anpd-res-15-2024', 'br-anpd-res-18-2024']) {
    assert.deepEqual(parseH11Command(['execute', sourceId, ...command.slice(2)]), {
      kind: 'execute', directory: '/private/example', sourceId, maxProviderCalls: 1,
    });
  }
  const lgpd = ['execute', LGPD_SOURCE_ID, ...command.slice(2, -1)] as const;
  assert.equal(parseH11Command([...lgpd, '--max-provider-calls=2']).kind, 'execute');
  assert.throws(() => parseH11Command([...lgpd, '--max-provider-calls=1']), /H11_COMMAND_INVALID/);
  assert.deepEqual(parseH11Command(['preflight']), { kind: 'preflight' });
  assert.deepEqual(parseH11Command(['dry-run', '/private/example']),
    { kind: 'dry-run', directory: '/private/example' });
  for (const bad of [
    ['execute', 'br-anpd-res-99-2024', ...command.slice(2)],
    ['execute', 'constructor', ...command.slice(2)],
    ['execute', 'https://arbitrary.invalid', ...command.slice(2)],
    command.slice(0, -1),
    [...command.slice(0, 3), command[4]],
    [...command.slice(0, -1), '--max-provider-calls=2'],
    [...command, '--dsn=arbitrary'],
    ['dry-run', '--bypass'],
  ]) assert.throws(() => parseH11Command(bad), { message: 'H11_COMMAND_INVALID' });
});

test('hosted H11 entrypoint fails closed without the pinned target and explicit project CA', async () => {
  const result = spawnSync(process.execPath, ['--experimental-strip-types', script, 'preflight'], {
    env: { PATH: process.env.PATH }, encoding: 'utf8', timeout: 10_000,
  });
  assert.equal(result.status, 1);
  assert.equal(result.stdout, '');
  assert.equal(result.stderr.trim(), 'H11_HOSTED_TARGET_NOT_CONFIRMED');
});

const statementTimeout = "SET LOCAL statement_timeout = '15s'";
const idleTimeout = "SET LOCAL idle_in_transaction_session_timeout = '15s'";
const verified = { role_ok: true, session_ok: true, readonly_ok: true, isolation_ok: true };

function domainQuery(sql: string) {
  if (sql === RUNTIME_READONLY_PROBE_SQL) return { step: 'readiness', rows: [{ runtime_ready: true }] };
  if (sql.includes('SELECT status FROM rag.embedding_space')) return { step: 'space', rows: [{ status: 'active' }] };
  if (sql.includes('AS compatible')) return { step: 'catalog', rows: [{ compatible: true }] };
  if (sql.includes('AS ambiguous')) return { step: 'attempts', rows: [{ ambiguous: false, overage: false }] };
  if (sql.includes('AS daily_tokens')) return {
    step: 'budget', rows: [{ utc_day: '2026-12-02', daily_tokens: '0', monthly_tokens: '0', evaluation_tokens: '0' }],
  };
  if (sql.includes('SELECT vector_id, metadata')) return { step: 'projection', rows: [] };
  if (sql.includes('FROM rag.document_publication')) return { step: 'publication', rows: [] };
  if (sql.includes('AS job_blocked')) return {
    step: 'state', rows: [{ deleted: false, running: false, job_blocked: false }],
  };
  throw new Error('Unexpected SQL: ' + sql);
}

function syntheticSnapshot(_directory: string, pin: MvpSnapshotPin): ValidatedIngestionInput {
  const text = 'Art. 1º Texto sintético para testar o dry-run.';
  const bytes = Buffer.from('<p>' + text + '</p>');
  const source: SourceManifestEntry = {
    sourceId: pin.sourceId, canonicalUri: pin.canonicalUri, title: 'Teste sintético',
    kind: 'http', tenantId: 'public', expectedMediaTypes: ['text/html'], extractor: 'dou-html@1',
    license: { kind: 'other', reference: 'fixture sintética' }, language: 'pt-BR',
  };
  return {
    source: { ...source, extractor: pin.sourceId === LGPD_SOURCE_ID ? LGPD_EXTRACTOR : DOU_EXTRACTOR_CANDIDATE },
    fetched: {
      sourceId: source.sourceId, canonicalUri: source.canonicalUri, finalUri: pin.acquiredUri ?? source.canonicalUri,
      documentId: documentId('public', source.sourceId, source.canonicalUri), httpStatus: 200,
      declaredMediaType: 'text/html', sniffedMediaType: 'text/html', charset: 'utf-8',
      fetchedAt: pin.fetchedAt, contentSha256: sha256(bytes), byteSize: bytes.length, bytes,
    },
    normalized: normalizeLegalBlocks([{ kind: 'text', text }], source),
  };
}

type Scenario = {
  failAt?: readonly string[];
  verificationRows?: unknown[];
  commitTag?: string;
  loseConnectionAt?: string;
};

function dedicatedClient(scenario: Scenario = {}) {
  const events: string[] = [];
  const statements: string[] = [];
  let inTransaction = false;
  let onError: (() => void) | undefined;
  function fail(step: string) {
    if (!scenario.failAt?.includes(step)) return;
    throw Object.assign(new Error(credentialMarker), { code: step === 'budget' ? '57014' : 'XX000' });
  }
  const client: ReadonlyClient = {
    on(_event, listener) { onError = listener; },
    async connect() {
      events.push('connect');
      fail('connect');
    },
    async query<Row>(sql: string) {
      statements.push(sql);
      if (sql === BEGIN_H11_READONLY_SQL) {
        events.push('begin');
        fail('begin');
        assert.equal(inTransaction, false);
        inTransaction = true;
        return { command: 'BEGIN', rows: [], rowCount: null };
      }
      if (sql === 'ROLLBACK' || sql === 'COMMIT') {
        const step = sql.toLowerCase();
        events.push(step);
        fail(step);
        inTransaction = false;
        return { command: sql === 'COMMIT' ? scenario.commitTag ?? sql : sql, rows: [], rowCount: null };
      }
      assert.equal(inTransaction, true, 'all queries must use the same client inside its transaction');
      if (sql === statementTimeout || sql === idleTimeout) {
        events.push(sql);
        return { command: 'SET', rows: [], rowCount: null };
      }
      const { step, rows } = sql === VERIFY_H11_READONLY_SQL
        ? { step: 'verify', rows: scenario.verificationRows ?? [verified] }
        : domainQuery(sql);
      events.push(step);
      fail(step);
      if (scenario.loseConnectionAt === step) onError?.();
      return { command: 'SELECT', rows: rows as Row[], rowCount: rows.length };
    },
    async end() {
      events.push('end');
      inTransaction = false;
      fail('end');
    },
  };
  return { client, events, statements, inTransaction: () => inTransaction };
}

function forbidVectorStore(): never {
  assert.fail('Operational reads must not construct PgVector');
}

function forbidReadonlyClient(): never {
  assert.fail('Execute must keep its PgVector path');
}

test('preflight validates TLS and runs readiness, catalog and ledger on one dedicated transaction', async t => {
  const connection = dedicatedClient();
  const fetch = t.mock.method(globalThis, 'fetch', () => assert.fail('preflight attempted a provider call'));
  const result = await runH11Command(['preflight'], {
    environment, createVectorStore: forbidVectorStore,
    createClient(config) {
      assert.deepEqual(config.ssl, {
        rejectUnauthorized: true, servername: hostname, ca: rootCertificates[0].trim(),
      });
      assert.equal(config.connectionTimeoutMillis, 5000);
      return connection.client;
    },
  });
  assert.ok('spaceStatus' in result);
  assert.equal(result.spaceStatus, 'active');
  assert.equal(result.catalogCompatible, true);
  assert.deepEqual(result.attempts, { ambiguous: false, overage: false });
  assert.deepEqual(connection.events, [
    'connect', 'begin', 'verify', statementTimeout, idleTimeout,
    'readiness', 'space', 'catalog', 'attempts', 'budget', 'commit', 'end',
  ]);
  assert.equal(connection.statements[0], 'BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY;');
  assert.equal(connection.inTransaction(), false);
  assert.equal(fetch.mock.callCount(), 0);
});

test('dry-run reads all admitted snapshots inside a single verified transaction without provider dispatch', async t => {
  const connection = dedicatedClient();
  const fetch = t.mock.method(globalThis, 'fetch', () => assert.fail('dry-run attempted a provider call'));
  const result = await runH11Command(['dry-run', '/private/example'], {
    environment, createClient: () => connection.client, createVectorStore: forbidVectorStore,
    validateSnapshot: syntheticSnapshot,
  });
  assert.ok('documents' in result);
  assert.deepEqual(result.documents.map(doc => [
    doc.sourceId, doc.profile, doc.initialBatches, doc.operationalCallLimit, doc.admission, doc.blocked,
  ]), [
    ['br-anpd-res-15-2024', 'S512', 1, 1, 'blocked', ['H11_PLAN_MISMATCH']],
    ['br-anpd-res-18-2024', 'S512', 1, 1, 'blocked', ['H11_PLAN_MISMATCH']],
    [LGPD_SOURCE_ID, 'S512', 1, 2, 'blocked', ['H11_PLAN_MISMATCH']],
  ]);
  assert.deepEqual(connection.events.slice(0, 10), [
    'connect', 'begin', 'verify', statementTimeout, idleTimeout,
    'readiness', 'space', 'catalog', 'attempts', 'budget',
  ]);
  assert.deepEqual(connection.events.slice(10, -2).sort(), [
    'projection', 'projection', 'projection', 'publication', 'publication', 'publication', 'state', 'state', 'state',
  ]);
  assert.deepEqual(connection.events.slice(-2), ['commit', 'end']);
  assert.equal(connection.statements[0], 'BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY;');
  assert.equal(connection.inTransaction(), false);
  assert.equal(fetch.mock.callCount(), 0);
});

test('execute retains PgVector readiness and rejects missing credentials and unpinned snapshots', async t => {
  const fetch = t.mock.method(globalThis, 'fetch', () => assert.fail('execute dispatched before validating its gates'));
  const directory = await mkdtemp(join(tmpdir(), 'h11-ops-empty-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  t.after(() => { delete process.env.OPENAI_API_KEY; });

  const args = [...command.slice(0, 2), directory, ...command.slice(3)];
  const events: string[] = [];
  const options = {
    environment, createClient: forbidReadonlyClient,
    createVectorStore() {
      events.push('pgvector');
      return { pool: {
        async query<Row>(sql: string) {
          assert.equal(sql, RUNTIME_READONLY_PROBE_SQL);
          events.push('pool readiness');
          return { rows: [{ runtime_ready: true }] as Row[], rowCount: 1 };
        },
        async connect(): Promise<never> {
          assert.fail('execute checked out an ingestion connection before validation');
        },
        async end() { events.push('pool end'); },
      } };
    },
  };
  await assert.rejects(runH11Command(args, options), { code: 'EMBED_CREDENTIAL_UNAVAILABLE' });
  process.env.OPENAI_API_KEY = 'synthetic-openai-key';
  await assert.rejects(runH11Command(args, options), { code: 'MVP_QUARANTINE_PAIR_INVALID' });
  assert.deepEqual(events, [
    'pgvector', 'pool readiness', 'pool end', 'pgvector', 'pool readiness', 'pool end',
  ]);
  assert.equal(fetch.mock.callCount(), 0);
});

for (const [name, invalidEnvironment] of [
  ['wrong hostname', {
    ...environment, POSTGRES_CONNECTION_STRING: environment.POSTGRES_CONNECTION_STRING.replace(hostname, 'wrong.invalid'),
  }],
  ['missing CA', { ...environment, SUPABASE_CA_CERT_BASE64: '' }],
  ['malformed CA', { ...environment, SUPABASE_CA_CERT_BASE64: credentialMarker }],
] as const) {
  test(`preflight refuses ${name} before constructing a client`, async () => {
    let opened = false;
    await assert.rejects(runH11Command(['preflight'], {
      environment: invalidEnvironment, createVectorStore: forbidVectorStore,
      createClient: () => {
        opened = true;
        return dedicatedClient().client;
      },
    }));
    assert.equal(opened, false);
  });
}

for (const [name, verificationRows] of [
  ['wrong role', [{ ...verified, role_ok: false }]],
  ['wrong session identity', [{ ...verified, session_ok: false }]],
  ['read-write transaction', [{ ...verified, readonly_ok: false }]],
  ['wrong isolation', [{ ...verified, isolation_ok: false }]],
  ['missing field', [{ role_ok: true, session_ok: true, readonly_ok: true }]],
  ['ambiguous truth value', [{ ...verified, readonly_ok: 'true' }]],
  ['missing row', []],
  ['multiple rows', [verified, verified]],
] as const) {
  test(`preflight fails closed on ${name}`, async () => {
    const connection = dedicatedClient({ verificationRows: [...verificationRows] });
    await assert.rejects(runH11Command(['preflight'], {
      environment, createClient: () => connection.client, createVectorStore: forbidVectorStore,
    }));
    assert.deepEqual(connection.events, ['connect', 'begin', 'verify', 'rollback', 'end']);
    assert.equal(connection.inTransaction(), false);
  });
}

for (const [failure, activeSteps] of [
  ['connect', ['connect']],
  ['begin', ['connect', 'begin']],
  ['verify', ['connect', 'begin', 'verify']],
  ['readiness', ['verify', statementTimeout, idleTimeout, 'readiness']],
  ['catalog', ['readiness', 'space', 'catalog']],
  ['budget', ['catalog', 'attempts', 'budget']],
  ['projection', ['budget', 'projection']],
  ['commit', ['attempts', 'budget', 'commit']],
] as const) {
  test(`operational reads discard the dedicated client on ${failure} failure`, async () => {
    const connection = dedicatedClient({ failAt: [failure] });
    const args = failure === 'projection' ? ['dry-run', '/private/example'] : ['preflight'];
    await assert.rejects(runH11Command(args, {
      environment, createClient: () => connection.client, createVectorStore: forbidVectorStore,
      validateSnapshot: syntheticSnapshot,
    }));
    const isStarted = failure !== 'connect' && failure !== 'begin';
    const closeSteps = !isStarted && !connection.events.includes('rollback') ? ['end'] : ['rollback', 'end'];
    const i = connection.events.lastIndexOf(failure);
    assert.deepEqual(connection.events.slice(i - activeSteps.length + 1, i + 1), activeSteps);
    assert.deepEqual(connection.events.slice(i + 1), closeSteps);
    assert.equal(connection.inTransaction(), false);
  });
}

test('rollback and close failures cannot yield success or retain a reusable client', async () => {
  for (const scenario of [
    { failAt: ['catalog', 'rollback'] },
    { failAt: ['end'] },
    { commitTag: 'ROLLBACK' },
  ]) {
    const connection = dedicatedClient(scenario);
    await assert.rejects(runH11Command(['preflight'], {
      environment, createClient: () => connection.client, createVectorStore: forbidVectorStore,
    }));
    assert.equal(connection.events.at(-1), 'end');
    assert.equal(connection.events.filter(step => step === 'end').length, 1);
    assert.equal(connection.inTransaction(), false);
  }
});

test('connection loss during an operational read discards the client before the next query', async () => {
  const connection = dedicatedClient({ loseConnectionAt: 'catalog' });
  await assert.rejects(runH11Command(['preflight'], {
    environment, createClient: () => connection.client, createVectorStore: forbidVectorStore,
  }), { message: 'H11_READONLY_CONNECTION_LOST' });
  assert.deepEqual(connection.events.slice(-3), ['space', 'catalog', 'end']);
  assert.equal(connection.inTransaction(), false);
});

test('the query facade expires at the end of its callback and blocks transaction management', async () => {
  const connection = dedicatedClient();
  let saved: Transaction | undefined;
  await withH11ReadonlyClient(environment, undefined, async tx => {
    saved = tx;
    await assert.rejects(async () => tx.query('COMMIT'), { message: 'H11_READONLY_QUERY_INVALID' });
  }, () => connection.client);
  assert.ok(saved);
  const expired = saved;
  await assert.rejects(async () => expired.query(RUNTIME_READONLY_PROBE_SQL));
  assert.deepEqual(connection.events, [
    'connect', 'begin', 'verify', statementTimeout, idleTimeout, 'commit', 'end',
  ]);
});

function cliArgs(patch: string) {
  // Patch the installed driver's actual API before the entrypoint loads. Every
  // scenario short-circuits connect, so the fake DSN never leaves the process.
  const preload = `
    import { createRequire } from 'node:module';
    const { Client } = createRequire(${JSON.stringify(script)})('pg');
    ${patch}
  `;
  return ['--experimental-strip-types', '--import', 'data:text/javascript,' + encodeURIComponent(preload), script, 'preflight'];
}

test('CLI sanitizes a driver error and emits no successful result', () => {
  const result = spawnSync(process.execPath, cliArgs(`
    Client.prototype.connect = async function () {
      throw new Error(process.env.POSTGRES_CONNECTION_STRING);
    };
    Client.prototype.end = async function () {};
  `), { env: { PATH: process.env.PATH, ...environment }, encoding: 'utf8', timeout: 10_000 });
  assert.ifError(result.error);
  assert.equal(result.status, 1);
  assert.equal(result.stdout, '');
  assert.match(result.stderr, /^H11_[A-Z_]+\s*$/);
  assert.doesNotMatch(result.stderr, new RegExp(credentialMarker));
});

test('SIGTERM closes the CLI connection during a stalled transaction and emits no result', async () => {
  const child = spawn(process.execPath, cliArgs(`
    let pending;
    Client.prototype.connect = async function () {};
    Client.prototype.query = async function ({ text }) {
      if (text.startsWith('BEGIN')) return { command: 'BEGIN', rows: [], rowCount: null };
      process.stderr.write('transaction-started\\n');
      pending = setInterval(() => {}, 1000);
      return new Promise(() => {});
    };
    Client.prototype.end = async function () {
      clearInterval(pending);
      process.stderr.write('dedicated-client-closed\\n');
    };
  `), { env: { PATH: process.env.PATH, ...environment }, stdio: ['ignore', 'pipe', 'pipe'] });
  let stdout = '';
  let stderr = '';
  let interrupted = false;
  child.stdout.setEncoding('utf8').on('data', chunk => { stdout += chunk; });
  child.stderr.setEncoding('utf8').on('data', chunk => {
    stderr += chunk;
    if (!interrupted && stderr.includes('transaction-started\n')) {
      interrupted = true;
      child.kill('SIGTERM');
    }
  });
  const fallback = setTimeout(() => child.kill('SIGKILL'), 10_000);
  try {
    const [code, signal] = await once(child, 'close');
    assert.equal(signal, null);
    assert.equal(code, 1);
    assert.equal(stdout, '');
    assert.match(stderr, /^transaction-started\ndedicated-client-closed\nH11_[A-Z_]+\s*$/);
  } finally {
    clearTimeout(fallback);
  }
});

test('H11 binds paid confirmation and read-only preflight to the selected provider', async t => {
  const previous = process.env;
  process.env = { ...previous, RAG_EMBEDDING_PROVIDER: 'openrouter', OPENROUTER_API_KEY: 'router-private' };
  t.after(() => { process.env = previous; });
  const routerCommand = [...command];
  routerCommand[3] = '--confirm-paid-openrouter';
  assert.throws(() => parseH11Command(command), /H11_COMMAND_INVALID/);
  assert.equal(parseH11Command(routerCommand).kind, 'execute');
  const result = await runH11Command(['preflight'], {
    environment, createVectorStore: forbidVectorStore, createClient: () => dedicatedClient().client,
  });
  assert.ok('provider' in result);
  assert.equal(result.provider?.provider, 'openrouter');
  assert.equal(result.provider?.model, 'openai/text-embedding-3-small');
  assert.equal(result.credentialPresent, true);
  assert.doesNotMatch(JSON.stringify(result), /router-private/);
  process.env.RAG_EMBEDDING_PROVIDER = 'openai';
  assert.throws(() => parseH11Command(routerCommand), /H11_COMMAND_INVALID/);
});
