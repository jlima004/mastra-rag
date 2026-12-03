import type { PgVector } from '@mastra/pg';
import { RagEmbeddingError } from '../embeddings/errors.ts';
import type { EmbeddingProvider } from '../embeddings/provider.ts';
import type { Pool } from '../ingestion/database.ts';
import { embedRetrievalQuery, RETRIEVAL_SPACE } from './query-embedding.ts';

const SPACE_ID = RETRIEVAL_SPACE.spaceId;
const SOURCE_ID = /^[a-z0-9][a-z0-9-]{2,79}$/;
const DOCUMENT_ID = /^[a-f0-9]{64}$/;
const REQUEST_KEYS = new Set(['query', 'topK', 'sourceIds', 'documentIds']);
const ARTICLE = /^(.+:art\d+(?:-[a-z])?)(?::|$)/;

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

type CatalogChunk = {
  chunk_id: string;
  chunk_set_id: string;
  source_id: string;
  document_id: string;
  version_id: string;
  title: string;
  content: string;
  char_start: number;
  char_end: number;
  legal_unit_ids: string[];
  heading_path: string[];
  final_uri: string;
  fetched_at: Date;
};

type RetrievalResult = {
  chunkId: string;
  score: number;
  rank: number;
  text: string;
  citation: {
    sourceId: string;
    documentId: string;
    versionId: string;
    title: string;
    articleIds: string[];
    legalUnitIds: string[];
    headingPath: string[];
    locator: { charStart: number; charEnd: number };
    url: string;
    fetchedAt: string;
  };
};

type RetrievalResponse = { spaceId: string; status: 'ok' | 'empty'; results: RetrievalResult[] };

const VISIBLE_PUBLICATION = `
  FROM rag.document_publication p
  JOIN rag.index_build b USING (chunk_set_id, space_id)
  JOIN rag.embedding_space e USING (space_id)
  JOIN rag.document d ON d.document_id=p.document_id
  JOIN rag.source s ON (s.tenant_id,s.source_id)=(d.tenant_id,d.source_id)
  JOIN rag.chunk_set cs ON (cs.document_id,cs.chunk_set_id)=(p.document_id,p.chunk_set_id)`;
const VISIBLE_SCOPE = `
  WHERE p.space_id=$1 AND d.tenant_id=$2 AND e.status='active' AND b.status='published'
    AND d.deleted_at IS NULL AND s.deleted_at IS NULL
    AND ($3::text[] IS NULL OR d.source_id=ANY($3))
    AND ($4::text[] IS NULL OR d.document_id=ANY($4))`;

export async function retrievePublishedChunks({
  vector, provider, request, namespace, signal, onInvalidated,
}: {
  vector: Pick<PgVector, 'pool' | 'query'>;
  provider: EmbeddingProvider;
  request: RetrievalRequest;
  namespace: 'public';
  signal: AbortSignal;
  onInvalidated?: (count: number) => void;
}): Promise<RetrievalResponse> {
  const db: Pool = vector.pool;
  const { rowCount } = await db.query(`SELECT 1 FROM rag.embedding_space
    WHERE space_id=$1 AND status='active' AND provider=$2 AND embedding_model=$3
      AND embedding_version=$4 AND dimension=$5 AND metric=$6 AND vector_type=$7`,
  [SPACE_ID, RETRIEVAL_SPACE.provider, RETRIEVAL_SPACE.embeddingModel, RETRIEVAL_SPACE.embeddingVersion,
    RETRIEVAL_SPACE.dimension, RETRIEVAL_SPACE.metric, RETRIEVAL_SPACE.vectorType]);
  if (!rowCount) throw new RagEmbeddingError('EMBED_INVALID_SPACE');

  const scope = [SPACE_ID, namespace, request.sourceIds ?? null, request.documentIds ?? null];
  const allowedSets = async () => (await db.query<{ chunk_set_id: string }>(
    `SELECT p.chunk_set_id ${VISIBLE_PUBLICATION} ${VISIBLE_SCOPE}`, scope,
  )).rows.map(row => row.chunk_set_id);
  const empty: RetrievalResponse = { spaceId: SPACE_ID, status: 'empty', results: [] };
  let allowed = await allowedSets();
  if (!allowed.length) return empty;

  const queryVector = await embedRetrievalQuery(db, provider, request.query, signal);
  signal.throwIfAborted();
  for (let attempt = 0; attempt < 2; attempt++) {
    const candidates = await vector.query({
      indexName: SPACE_ID, namespace, queryVector, topK: 2 * request.topK,
      // PgVector uses a strict comparison, so its default -1 excludes score -1.
      minScore: -Infinity,
      filter: { chunk_set_id: { $in: allowed } },
    });
    if (!candidates.length) return empty;
    const { rows } = await db.query<CatalogChunk>(`
      SELECT c.chunk_id, c.chunk_set_id, c.content, c.char_start, c.char_end,
        c.legal_unit_ids, c.heading_path, d.source_id, d.document_id, d.title,
        v.version_id, v.final_uri, v.fetched_at
      ${VISIBLE_PUBLICATION}
      JOIN rag.chunk c ON c.chunk_set_id=cs.chunk_set_id
      JOIN rag.document_version v ON (v.document_id,v.version_id)=(cs.document_id,cs.version_id)
      ${VISIBLE_SCOPE} AND c.chunk_id=ANY($5::text[])
    `, [...scope, candidates.map(candidate => candidate.id)]);
    const byId = new Map(rows.map(row => [row.chunk_id, row]));
    const results: RetrievalResult[] = [];
    for (const { id, score, metadata } of candidates) {
      const row = byId.get(id);
      if (!row || !Number.isFinite(score) || metadata?.chunk_id !== id ||
          metadata.chunk_set_id !== row.chunk_set_id || metadata.document_id !== row.document_id) continue;
      results.push({
        chunkId: id, rank: results.length + 1, score: Math.max(-1, Math.min(1, score)),
        // E2 stores any rendered header before the body. The recorded UTF-16
        // offsets give the exact body length even when it contains a separator.
        text: row.content.slice(-(row.char_end - row.char_start)),
        citation: {
          sourceId: row.source_id, documentId: row.document_id, versionId: row.version_id,
          title: row.title, headingPath: row.heading_path, legalUnitIds: row.legal_unit_ids,
          articleIds: [...new Set(row.legal_unit_ids.flatMap(id => ARTICLE.exec(id)?.[1] ?? []))],
          locator: { charStart: row.char_start, charEnd: row.char_end },
          url: row.final_uri, fetchedAt: row.fetched_at.toISOString(),
        },
      });
    }
    const invalidated = candidates.length - results.length;
    if (invalidated) onInvalidated?.(invalidated);
    if (attempt === 0 && invalidated > candidates.length / 2) {
      allowed = await allowedSets();
      if (!allowed.length) return empty;
      signal.throwIfAborted();
      continue;
    }
    return results.length
      ? { spaceId: SPACE_ID, status: 'ok', results: results.slice(0, request.topK) }
      : empty;
  }
  return empty;
}
