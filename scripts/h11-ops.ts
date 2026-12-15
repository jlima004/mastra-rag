import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { ValidatedIngestionInput } from '../src/mastra/rag/ingestion/catalog.ts';
import type { Pool } from '../src/mastra/rag/ingestion/database.ts';
import { OpsError } from '../src/mastra/rag/ingestion/errors.ts';
import {
  approvedProviderCallLimit, executeApprovedIngestion, ingestionFailureCode, isApprovedSource, readDocuments, readPreflight,
  type ApprovedSource,
} from '../src/mastra/rag/ingestion/h11.ts';
import { assertDirectOpenAITransport, embeddingConfig } from '../src/mastra/rag/embeddings/openai.ts';
import { MVP_EXPERIMENTAL_CORPUS, validateMvpSnapshot, type MvpSnapshotPin } from '../src/mastra/rag/processing/mvp-corpus.ts';
import { SUPABASE_PROJECT_REF, type DatabaseEnvironment } from '../src/mastra/storage/supabase-config.ts';
import { verifySupabaseRuntimeReadonly } from '../src/mastra/storage/supabase-runtime-probe.ts';
import { withH11ReadonlyClient, type ReadonlyClientFactory } from './h11-ops-readonly.ts';

export { readPreflight };

type Command =
  | { kind: 'preflight' }
  | { kind: 'dry-run'; directory: string }
  | { kind: 'execute'; directory: string; sourceId: ApprovedSource; maxProviderCalls: 1 | 2 };

export function parseH11Command(args: readonly string[]): Command {
  if (args.length === 1 && args[0] === 'preflight') return { kind: 'preflight' };
  if (args.length === 2 && args[0] === 'dry-run' && directoryArg(args[1])) {
    return { kind: 'dry-run', directory: args[1] };
  }
  if (args.length === 5 && args[0] === 'execute' && isApprovedSource(args[1]) && directoryArg(args[2]) &&
      args[3] === `--confirm-paid-${embeddingConfig().provider}`) {
    const maxProviderCalls = approvedProviderCallLimit(args[1]);
    if (args[4] === `--max-provider-calls=${maxProviderCalls}`) {
      return { kind: 'execute', directory: args[2], sourceId: args[1], maxProviderCalls };
    }
  }
  throw new OpsError('H11_COMMAND_INVALID');
}

function directoryArg(value: string): boolean {
  return !!value && !value.startsWith('-');
}

export async function runH11Operation(pool: Pool, args: readonly string[], signal?: AbortSignal) {
  const command = parseH11Command(args);
  if (command.kind !== 'execute') throw new OpsError('H11_COMMAND_INVALID');
  return executeApprovedIngestion(pool, command.directory, command.sourceId, signal);
}

type H11Environment = DatabaseEnvironment & { H11_SUPABASE_PROJECT_REF?: string };
type H11CommandOptions = {
  environment?: H11Environment;
  signal?: AbortSignal;
  createClient?: ReadonlyClientFactory;
  createVectorStore?: (environment: DatabaseEnvironment) => { pool: Pool };
  validateSnapshot?: (directory: string, pin: MvpSnapshotPin) => ValidatedIngestionInput;
};

export async function runH11Command(args: readonly string[], options: H11CommandOptions = {}) {
  const command = parseH11Command(args);
  const { environment = process.env, signal, createClient, validateSnapshot = validateMvpSnapshot } = options;
  assertDirectOpenAITransport();
  if (environment.H11_SUPABASE_PROJECT_REF !== SUPABASE_PROJECT_REF || !environment.SUPABASE_CA_CERT_BASE64) {
    throw new OpsError('H11_HOSTED_TARGET_NOT_CONFIRMED');
  }

  if (command.kind !== 'execute') {
    const inputs = command.kind === 'dry-run'
      ? MVP_EXPERIMENTAL_CORPUS.snapshots.map(pin => validateSnapshot(command.directory, pin))
      : null;
    return withH11ReadonlyClient(environment, signal, async tx => {
      await verifySupabaseRuntimeReadonly(tx);
      return inputs ? { documents: await readDocuments(tx, inputs) } : readPreflight(tx);
    }, createClient);
  }

  const createVectorStore = options.createVectorStore ??
    (await import('../src/mastra/storage/supabase-vector.ts')).createSupabaseVectorStore;
  const { pool } = createVectorStore(environment);
  try {
    await verifySupabaseRuntimeReadonly(pool);
    return await runH11Operation(pool, args, signal);
  } finally {
    await pool.end();
  }
}

async function main() {
  const controller = new AbortController();
  const abort = () => controller.abort();
  process.once('SIGINT', abort);
  process.once('SIGTERM', abort);
  try {
    const result = await runH11Command(process.argv.slice(2), { signal: controller.signal });
    process.stdout.write(JSON.stringify(result, null, 2) + '\n');
  } finally {
    process.removeListener('SIGINT', abort);
    process.removeListener('SIGTERM', abort);
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  try {
    await main();
  } catch (error) {
    process.stderr.write(ingestionFailureCode(error) + '\n');
    process.exitCode = 1;
  }
}
