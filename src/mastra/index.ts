import { Mastra } from '@mastra/core/mastra';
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
      tursoDurabilityDeleteRoute, createRetrievalRoute(),
    ],
  },
});
