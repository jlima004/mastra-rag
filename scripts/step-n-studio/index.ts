import { Mastra } from '@mastra/core/mastra';
import { createFakeEmbeddingProvider } from '../../src/mastra/rag/ingestion/fake-provider.ts';
import { createDocumentsRoute } from '../../src/mastra/rag/ingestion/runtime.ts';
import { createDocumentIngestionWorkflow, DOCUMENT_INGESTION_ID } from '../../src/mastra/rag/ingestion/workflow.ts';
import { createServerAuth } from '../../src/mastra/security/server-auth.ts';
import { createRuntimeStorage } from '../../src/mastra/storage/runtime-storage.ts';
import { openE2LocalPool } from '../e2-local.ts';

// The separate Studio harness uses the guarded local fixture and never constructs a paid provider.
const pool = await openE2LocalPool();
const provider = createFakeEmbeddingProvider().provider;
const dependencies = {
  getPool: () => pool,
  getDirectory: () => process.env.RAG_DOCUMENT_SNAPSHOT_DIR,
  executionEnabled: () => process.env.STEP_N_SIMULATED_EXECUTION === 'true',
  provider: { planning: provider, forExecution: () => provider, assertTransport() {}, hasCredential: () => true },
};

export const mastra = new Mastra({
  storage: createRuntimeStorage({ TURSO_DATABASE_URL: 'file:step-n-studio.db' }),
  workflows: { [DOCUMENT_INGESTION_ID]: createDocumentIngestionWorkflow(dependencies) },
  server: {
    host: '127.0.0.1',
    auth: createServerAuth(),
    apiRoutes: [createDocumentsRoute(dependencies)],
  },
});
