import { Socket } from 'node:net';
import { Client, type ClientConfig, type QueryConfig, type QueryResultRow } from 'pg';
import { OpsError } from '../src/mastra/rag/ingestion/errors.ts';
import type { Transaction } from '../src/mastra/rag/ingestion/database.ts';
import { requireRuntimeRagAppConnectionString, type DatabaseEnvironment } from '../src/mastra/storage/supabase-config.ts';
import { resolveSupabaseTlsOptions } from '../src/mastra/storage/supabase-tls.ts';

export const BEGIN_H11_READONLY_SQL = 'BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY;';
export const VERIFY_H11_READONLY_SQL = `SELECT
  current_user = 'rag_app' AS role_ok,
  session_user = 'rag_app' AS session_ok,
  current_setting('transaction_read_only') = 'on' AS readonly_ok,
  current_setting('transaction_isolation') = 'repeatable read' AS isolation_ok;`;

type Protection = { role_ok: boolean; session_ok: boolean; readonly_ok: boolean; isolation_ok: boolean };

export { OpsError };

export interface ReadonlyClient {
  connect(): Promise<unknown>;
  query<Row = Record<string, unknown>>(
    sql: string, values?: unknown[],
  ): Promise<{ rows: Row[]; rowCount: number | null; command: string }>;
  on(event: 'error', listener: () => void): unknown;
  end(discard?: boolean): Promise<void>;
}

export type ReadonlyClientFactory = (config: ClientConfig) => ReadonlyClient;

function createPostgresClient(config: ClientConfig): ReadonlyClient {
  const socket = new Socket();
  const client = new Client({ ...config, stream: () => socket });
  return {
    connect: () => client.connect(),
    query: <Row>(text: string, values?: unknown[]) => {
      // One statement per call even when there are no bind parameters.
      const query: QueryConfig<unknown[]> & { queryMode: 'extended' } = { text, values, queryMode: 'extended' };
      return client.query<Row & QueryResultRow>(query);
    },
    on: (event, listener) => client.on(event, listener),
    end: async discard => {
      // A peer can leave a graceful close or an interrupted handshake pending.
      let timer: ReturnType<typeof setTimeout> | undefined;
      try {
        const closed = client.end();
        if (discard) socket.destroy();
        await Promise.race([closed, new Promise<never>((_, reject) => {
          timer = setTimeout(() => reject(new OpsError('H11_READONLY_CLEANUP_FAILED')), 5_000);
        })]);
      } catch (error) {
        socket.destroy();
        throw error;
      } finally {
        clearTimeout(timer);
      }
    },
  };
}

export async function withH11ReadonlyClient<T>(
  environment: DatabaseEnvironment,
  signal: AbortSignal | undefined,
  work: (tx: Transaction) => Promise<T>,
  createClient: ReadonlyClientFactory = createPostgresClient,
): Promise<T> {
  const dsn = requireRuntimeRagAppConnectionString(environment);
  const ssl = resolveSupabaseTlsOptions(dsn, environment);
  if (!ssl) throw new OpsError('H11_HOSTED_TARGET_NOT_CONFIRMED');
  if (signal?.aborted) throw new OpsError('H11_OPERATION_INTERRUPTED');
  const url = new URL(dsn);
  // pg would let sslmode in a connectionString override the explicit project CA.
  const client = createClient({
    host: url.hostname,
    port: Number(url.port),
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database: url.pathname.slice(1),
    ssl,
    connectionTimeoutMillis: 5_000,
    query_timeout: 20_000,
  });

  let discard = false;
  let connectionLost = false;
  client.on('error', () => { connectionLost = true; });
  const checkConnection = () => {
    if (signal?.aborted) throw new OpsError('H11_OPERATION_INTERRUPTED');
    if (connectionLost) throw new OpsError('H11_READONLY_CONNECTION_LOST');
  };
  const query = async <Row>(sql: string, values?: unknown[]) => {
    checkConnection();
    try {
      const result = await client.query<Row>(sql, values);
      checkConnection();
      return result;
    } catch {
      checkConnection();
      throw new OpsError('H11_OPERATION_FAILED');
    }
  };
  const run = async () => {
    try {
      await client.connect();
    } catch {
      discard = true;
      throw new OpsError('H11_READONLY_CONNECT_FAILED');
    }

    try {
      const begin = await query(BEGIN_H11_READONLY_SQL);
      if (begin.command !== 'BEGIN') throw new OpsError('H11_READONLY_BEGIN_FAILED');
    } catch {
      discard = true;
      checkConnection();
      throw new OpsError('H11_READONLY_BEGIN_FAILED');
    }

    let readable = false;
    const tx: Transaction = {
      query: async (sql, values) => {
        if (!readable || !/^\s*(?:SELECT|WITH)\b/i.test(sql)) {
          throw new OpsError('H11_READONLY_QUERY_INVALID');
        }
        return query(sql, values);
      },
    };
    try {
      const { rows } = await query<Protection>(VERIFY_H11_READONLY_SQL);
      const [protection] = rows;
      if (rows.length !== 1 || protection?.role_ok !== true || protection.session_ok !== true ||
          protection.readonly_ok !== true || protection.isolation_ok !== true) {
        throw new OpsError('H11_READONLY_TRANSACTION_UNVERIFIED');
      }
      await query("SET LOCAL statement_timeout = '15s'");
      await query("SET LOCAL idle_in_transaction_session_timeout = '15s'");

      readable = true;
      const result = await work(tx);
      readable = false;
      const commit = await query('COMMIT');
      if (commit.command !== 'COMMIT') throw new OpsError('H11_READONLY_COMMIT_FAILED');
      return result;
    } catch (error) {
      readable = false;
      if (!signal?.aborted && !connectionLost) {
        try {
          await query('ROLLBACK');
        } catch {
          discard = true;
        }
      }
      throw error;
    }
  };

  let interrupt: () => void = () => {};
  const interrupted = new Promise<never>((_, reject) => {
    interrupt = () => reject(new OpsError('H11_OPERATION_INTERRUPTED'));
  });
  signal?.addEventListener('abort', interrupt, { once: true });
  try {
    const result = await Promise.race([run(), interrupted]);
    checkConnection();
    return result;
  } finally {
    try {
      await client.end(discard || connectionLost || signal?.aborted);
    } catch {
      throw new OpsError('H11_READONLY_CLEANUP_FAILED');
    } finally {
      signal?.removeEventListener('abort', interrupt);
    }
    checkConnection();
  }
}
