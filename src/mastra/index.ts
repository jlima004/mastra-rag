import { Mastra } from '@mastra/core/mastra';
import { createDocumentsRoute, documentIngestionRuntime } from './rag/ingestion/runtime.ts';
import { createDocumentIngestionWorkflow, DOCUMENT_INGESTION_ID } from './rag/ingestion/workflow.ts';
import { createKnowledgeGraphBuildWorkflow, KNOWLEDGE_GRAPH_BUILD_ID } from './rag/graph/workflow.ts';
import { createRagAgent, RAG_AGENT_ID } from './rag/agent/agent.ts';
import { createRetrievalRoute } from './rag/retrieval/route.ts';
import { createServerAuth } from './security/server-auth.ts';
import { createRuntimeStorage } from './storage/runtime-storage.ts';
import { supabaseReadinessRoute } from './readiness/supabase-readiness.ts';
import { tursoDurabilityCreateRoute, tursoDurabilityReadRoute, tursoDurabilityDeleteRoute } from './durability/turso-routes.ts';

export const mastra = new Mastra({
  // Turso persists runtime state; Supabase pgvector remains independent.
  storage: createRuntimeStorage(),
  agents: { [RAG_AGENT_ID]: createRagAgent() },
  workflows: {
    [DOCUMENT_INGESTION_ID]: createDocumentIngestionWorkflow(documentIngestionRuntime),
    [KNOWLEDGE_GRAPH_BUILD_ID]: createKnowledgeGraphBuildWorkflow(documentIngestionRuntime.getPool),
  },
  server: {
    middleware: [{
      path: '/api/agents/*',
      handler: async (c, next) => {
        const path = c.req.path.split('/').map(segment => {
          try { return decodeURIComponent(segment); } catch { return segment; }
        }).join('/');
        const base = `/api/agents/${RAG_AGENT_ID}`;
        if (path !== base && !path.startsWith(`${base}/`)) return next();
        if ((c.req.method === 'GET' && path === base) ||
            (c.req.method === 'POST' && (path === `${base}/stream` || path === `${base}/generate`))) {
          return next();
        }
        return c.notFound();
      },
    }],
    auth: createServerAuth(),
    apiRoutes: [
      supabaseReadinessRoute, tursoDurabilityCreateRoute, tursoDurabilityReadRoute,
      tursoDurabilityDeleteRoute, createRetrievalRoute(), createDocumentsRoute(),
    ],
  },
});
