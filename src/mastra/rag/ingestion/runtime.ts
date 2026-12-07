import { registerApiRoute } from '@mastra/core/server';
import { createSupabaseVectorStore } from '../../storage/supabase-vector.ts';
import { listKnownDocuments } from './documents.ts';
import { isDocumentOperator, type DocumentIngestionDependencies } from './workflow.ts';

let vector: ReturnType<typeof createSupabaseVectorStore> | undefined;

export const documentIngestionRuntime: DocumentIngestionDependencies = {
  getPool: () => (vector ??= createSupabaseVectorStore()).pool,
  getDirectory: () => process.env.RAG_DOCUMENT_SNAPSHOT_DIR,
  executionEnabled: () => process.env.RAG_DOCUMENT_INGESTION_PAID_ENABLED === 'true',
};

export function createDocumentsRoute(deps = documentIngestionRuntime) {
  return registerApiRoute('/internal/rag/documents', {
    method: 'GET',
    requiresAuth: true,
    handler: async c => {
      if (!isDocumentOperator(c.get('requestContext'))) return c.json({ status: 'forbidden' }, 403);
      c.header('Cache-Control', 'no-store');
      try {
        const documents = await listKnownDocuments(deps.getPool(), deps.getDirectory());
        return c.json({ documents });
      } catch {
        return c.json({ status: 'unavailable' }, 503);
      }
    },
  });
}
