import { registerApiRoute } from '@mastra/core/server';
import { RAG_OPERATOR_ID } from '../../security/server-auth.ts';
import { createSupabaseVectorStore } from '../../storage/supabase-vector.ts';
import { RagEmbeddingError } from '../embeddings/errors.ts';
import {
  assertDirectOpenAITransport, createOpenAIEmbeddingProvider, hasOpenAIEmbeddingCredential,
} from '../embeddings/openai.ts';
import { parseRetrievalRequest, retrievePublishedChunks } from './retrieve.ts';

const MAX_BODY_BYTES = 16 * 1024;
let vector: ReturnType<typeof createSupabaseVectorStore> | undefined;

export async function readRetrievalBody(request: Request): Promise<unknown> {
  if (Number(request.headers.get('content-length')) > MAX_BODY_BYTES || !request.body) {
    throw new Error('Invalid retrieval body size');
  }
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let bytes = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > MAX_BODY_BYTES) throw new Error('Invalid retrieval body size');
      chunks.push(value);
    }
    return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks, bytes)));
  } finally {
    void reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}

type RetrievalDependencies = Pick<Parameters<typeof retrievePublishedChunks>[0], 'vector' | 'provider'>;

function runtimeDependencies(): RetrievalDependencies {
  if (process.env.RAG_QUERY_EMBEDDINGS_ENABLED !== 'true' || !hasOpenAIEmbeddingCredential()) {
    throw new RagEmbeddingError('EMBED_PAID_NOT_AUTHORIZED');
  }
  assertDirectOpenAITransport();
  vector ??= createSupabaseVectorStore();
  return { vector, provider: createOpenAIEmbeddingProvider({ allowPaidCalls: true }) };
}

export function createRetrievalRoute(loadDependencies: () => RetrievalDependencies = runtimeDependencies) {
  return registerApiRoute('/internal/rag/retrieve', {
    method: 'POST',
    requiresAuth: true,
    handler: async c => {
      const principal = c.get('requestContext').get('user') as { id?: string; role?: string } | undefined;
      if (principal?.id !== RAG_OPERATOR_ID || principal.role !== 'admin') {
        return c.json({ status: 'forbidden' }, 403);
      }
      c.header('Cache-Control', 'no-store');
      const body = await readRetrievalBody(c.req.raw).catch(() => undefined);
      const request = parseRetrievalRequest(body);
      if (!request) return c.json({ status: 'invalid_request' }, 400);

      try {
        const result = await retrievePublishedChunks({
          ...loadDependencies(), request, namespace: 'public', signal: c.req.raw.signal,
          onInvalidated: count => c.get('mastra').getLogger().warn('RAG retrieval invalidated candidates', { count }),
        });
        return c.json(result);
      } catch (error) {
        if (error instanceof RagEmbeddingError && error.code === 'EMBED_BUDGET_EXCEEDED') {
          return c.json({ status: 'budget_exceeded' }, 429);
        }
        return c.json({ status: 'unavailable' }, 503);
      }
    },
  });
}
