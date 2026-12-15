import { createSupabaseVectorStore } from '../../storage/supabase-vector.ts';
import { RagEmbeddingError } from '../embeddings/errors.ts';
import {
  assertDirectOpenAITransport, createEmbeddingProvider, embeddingConfig, hasEmbeddingCredential,
} from '../embeddings/openai.ts';
import type { retrievePublishedChunks } from './retrieve.ts';

let vector: ReturnType<typeof createSupabaseVectorStore> | undefined;

type RetrievalDependencies = Pick<Parameters<typeof retrievePublishedChunks>[0], 'vector' | 'provider'>;

export function loadRetrievalDependencies(): RetrievalDependencies {
  const { provider } = embeddingConfig();
  if (process.env.RAG_QUERY_EMBEDDINGS_ENABLED !== 'true' || !hasEmbeddingCredential(provider)) {
    throw new RagEmbeddingError('EMBED_PAID_NOT_AUTHORIZED');
  }
  assertDirectOpenAITransport();
  vector ??= createSupabaseVectorStore();
  return { vector, provider: createEmbeddingProvider({ provider, allowPaidCalls: true }) };
}
