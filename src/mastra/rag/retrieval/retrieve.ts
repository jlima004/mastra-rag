import type { PgVector } from '@mastra/pg';
import { RagEmbeddingError } from '../embeddings/errors.ts';
import type { EmbeddingProvider } from '../embeddings/provider.ts';
import type { Pool } from '../ingestion/database.ts';
import { expandGraph, type GraphDiagnostic } from '../graph/expand.ts';
import {
  CATALOG_CHUNK_JOINS, CATALOG_COLUMNS, VISIBLE_PUBLICATION, VISIBLE_SCOPE,
  catalogCandidate, type CatalogChunk, type RetrievalResult, type RetrievalScope,
} from './catalog.ts';
import { questionRelevance, rankComplementary, relevantComplements } from './refine.ts';
import { embedRetrievalQuery, RETRIEVAL_SPACE } from './query-embedding.ts';

const SPACE_ID = RETRIEVAL_SPACE.spaceId;
const SOURCE_ID = /^[a-z0-9][a-z0-9-]{2,79}$/;
const DOCUMENT_ID = /^[a-f0-9]{64}$/;
const REQUEST_KEYS = new Set(['query', 'topK', 'sourceIds', 'documentIds']);

type RetrievalRequest = {
  query: string;
  topK: number;
  sourceIds?: string[];
  documentIds?: string[];
};

function idList(input: unknown, pattern: RegExp): input is string[] | undefined {
  return input === undefined || (Array.isArray(input) && input.length > 0 && input.length <= 20 &&
    input.every(value => typeof value === 'string' && pattern.test(value)));
}

export function parseRetrievalRequest(input: unknown): RetrievalRequest | undefined {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return;
  const { query, topK = 5, sourceIds, documentIds } = input as Record<string, unknown>;
  if (Object.keys(input).some(key => !REQUEST_KEYS.has(key)) || typeof query !== 'string' ||
      typeof topK !== 'number' || !Number.isInteger(topK) || topK < 1 || topK > 20 ||
      !idList(sourceIds, SOURCE_ID) || !idList(documentIds, DOCUMENT_ID)) return;
  const trimmed = query.trim();
  if (!trimmed || [...trimmed].length > 1_000 || /[\u0000\uD800-\uDFFF]/u.test(trimmed)) return;
  return { query: trimmed, topK, sourceIds, documentIds };
}

type RetrievalResponse = {
  spaceId: string;
  status: 'ok' | 'empty';
  results: RetrievalResult[];
  graph?: GraphDiagnostic;
};

export async function retrievePublishedChunks({
  vector, provider, request, namespace, signal, onInvalidated, strategy = 'vector',
}: {
  vector: Pick<PgVector, 'pool' | 'query'>;
  provider: EmbeddingProvider;
  request: RetrievalRequest;
  namespace: 'public';
  signal: AbortSignal;
  onInvalidated?: (count: number) => void;
  strategy?: 'vector' | 'diversified' | 'graph';
}): Promise<RetrievalResponse> {
  const db: Pool = vector.pool;
  const { rowCount } = await db.query(`SELECT 1 FROM rag.embedding_space
    WHERE space_id=$1 AND status='active' AND provider=$2 AND embedding_model=$3
      AND embedding_version=$4 AND dimension=$5 AND metric=$6 AND vector_type=$7`,
  [SPACE_ID, RETRIEVAL_SPACE.provider, RETRIEVAL_SPACE.embeddingModel, RETRIEVAL_SPACE.embeddingVersion,
    RETRIEVAL_SPACE.dimension, RETRIEVAL_SPACE.metric, RETRIEVAL_SPACE.vectorType]);
  if (!rowCount) throw new RagEmbeddingError('EMBED_INVALID_SPACE');

  const scope: RetrievalScope = [SPACE_ID, namespace, request.sourceIds ?? null, request.documentIds ?? null];
  const topK = strategy === 'vector' ? request.topK : Math.min(request.topK, 18);
  const allowedSets = async () => (await db.query<{ chunk_set_id: string }>(
    `SELECT p.chunk_set_id ${VISIBLE_PUBLICATION} ${VISIBLE_SCOPE} ORDER BY p.chunk_set_id`, scope,
  )).rows.map(row => row.chunk_set_id);
  const empty: RetrievalResponse = { spaceId: SPACE_ID, status: 'empty', results: [] };
  let allowed = await allowedSets();
  if (!allowed.length) return empty;

  const queryVector = await embedRetrievalQuery(db, provider, request.query, signal);
  signal.throwIfAborted();
  for (let attempt = 0; attempt < 2; attempt++) {
    const search = (sets: string[], limit: number) => vector.query({
      indexName: SPACE_ID, namespace, queryVector, topK: limit,
      // PgVector uses a strict comparison, so its default -1 excludes score -1.
      minScore: -Infinity,
      filter: { chunk_set_id: { $in: sets } },
    });
    const global = await search(allowed, 2 * topK);
    const candidates = [...global];
    // One current chunk set per document in the active embedding space.
    if (strategy !== 'vector' && allowed.length > 1) {
      for (const set of allowed) {
        signal.throwIfAborted();
        candidates.push(...await search([set], Math.min(topK, 8)));
      }
    }
    if (!candidates.length) return empty;
    const { rows } = await db.query<CatalogChunk>(`
      SELECT ${CATALOG_COLUMNS} ${VISIBLE_PUBLICATION} ${CATALOG_CHUNK_JOINS}
      ${VISIBLE_SCOPE} AND c.chunk_id=ANY($5::text[])
    `, [...scope, [...new Set(candidates.map(candidate => candidate.id))]]);
    const byId = new Map(rows.map(row => [row.chunk_id, row]));
    const results: RetrievalResult[] = [];
    const seen = new Set<string>();
    let invalidated = 0;
    for (const { id, score, metadata } of candidates) {
      const row = byId.get(id);
      if (!row || !Number.isFinite(score) || metadata?.chunk_id !== id ||
          metadata.chunk_set_id !== row.chunk_set_id || metadata.document_id !== row.document_id) {
        invalidated++;
        continue;
      }
      if (seen.has(id)) continue;
      seen.add(id);
      results.push(catalogCandidate(row, score, results.length + 1));
    }
    if (invalidated) onInvalidated?.(invalidated);
    if (attempt === 0 && invalidated > candidates.length / 2) {
      allowed = await allowedSets();
      if (!allowed.length) return empty;
      signal.throwIfAborted();
      continue;
    }
    if (strategy === 'vector' || !results.length) {
      return results.length ? { spaceId: SPACE_ID, status: 'ok', results: results.slice(0, topK) } : empty;
    }
    const relevance = questionRelevance(request.query);
    const globalIds = new Set(global.map(candidate => candidate.id));
    const eligible = relevantComplements(results, results.filter(hit => globalIds.has(hit.chunkId)).slice(0, topK), relevance);
    const initial = rankComplementary(eligible, relevance, topK);
    if (strategy === 'graph' && initial.length) {
      const { results: expanded, graph } = await expandGraph({
        pool: db, scope, query: request.query, relevance, queryVector, candidates: initial, topK, signal,
      });
      return { spaceId: SPACE_ID, status: expanded.length ? 'ok' : 'empty', results: expanded, graph };
    }
    return { spaceId: SPACE_ID, status: 'ok', results: initial };
  }
  return empty;
}
