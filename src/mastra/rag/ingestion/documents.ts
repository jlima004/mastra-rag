import { lstatSync } from 'node:fs';
import { isAbsolute, join } from 'node:path';
import { EMBEDDING_ERROR_CODES } from '../embeddings/errors.ts';
import { MVP_EXPERIMENTAL_CORPUS, type MvpSnapshotPin } from '../processing/mvp-corpus.ts';
import { SPACE } from './catalog.ts';
import type { Pool } from './database.ts';
import { OpsError } from './errors.ts';
import { withReadOnlyCatalog } from './h11.ts';

export function snapshotDirectory(directory: string | undefined, pin: MvpSnapshotPin): string {
  if (!directory || !isAbsolute(directory)) throw new OpsError('SNAPSHOT_UNAVAILABLE');
  const basename = join(directory, pin.sourceId + '-' + pin.rawSha256);
  for (const path of [basename + '.receipt.json', basename + '.source.html']) {
    try {
      lstatSync(path);
    } catch (error) {
      if (['ENOENT', 'ENOTDIR', 'EACCES', 'EPERM'].includes((error as NodeJS.ErrnoException).code ?? '')) {
        throw new OpsError('SNAPSHOT_UNAVAILABLE');
      }
      throw error;
    }
  }
  // The frozen snapshot validator still checks file custody, hashes and structure.
  return directory;
}

const jobFailureCodes = new Set<string>([
  ...EMBEDDING_ERROR_CODES,
  'E2_DATABASE_FAILURE', 'E2_IDENTITY_CONFLICT', 'E2_DOCUMENT_DELETED', 'E2_JOB_BUSY',
  'E2_JOB_FENCED', 'E2_JOB_BLOCKED', 'E2_SPACE_INVALID', 'E2_BUILD_INVALID',
  'E2_INPUT_INVALID', 'E2_PROJECTION_PURGED',
]);

type CatalogRow = {
  document_id: string;
  title: string | null;
  uri: string | null;
  version_id: string | null;
  published_at: Date | null;
  chunks: number;
  vectors: number;
  job_status: string | null;
  error_code: string | null;
};

export async function listKnownDocuments(pool: Pool, directory?: string) {
  const pins = MVP_EXPERIMENTAL_CORPUS.snapshots;
  const { rows } = await withReadOnlyCatalog(pool, tx => tx.query<CatalogRow>(`
    SELECT known.document_id, d.title, s.canonical_uri AS uri, cs.version_id, p.published_at,
      counts.chunks, counts.vectors, job.status AS job_status, job.error_code
    FROM unnest($1::text[]) AS known(document_id)
    LEFT JOIN rag.document d ON d.document_id=known.document_id
    LEFT JOIN rag.source s ON s.tenant_id=d.tenant_id AND s.source_id=d.source_id
    LEFT JOIN rag.document_publication p ON p.document_id=d.document_id AND p.space_id=$2
    LEFT JOIN rag.chunk_set cs ON cs.chunk_set_id=p.chunk_set_id
    LEFT JOIN LATERAL (
      SELECT count(c.chunk_id)::int AS chunks, count(v.vector_id)::int AS vectors
      FROM rag.chunk c
      LEFT JOIN rag.chunks_te3s_1536_v1 v ON v.namespace='public' AND v.vector_id=c.chunk_id
        AND v.metadata->>'document_id'=d.document_id AND v.metadata->>'chunk_set_id'=cs.chunk_set_id
        AND v.metadata->>'chunk_id'=c.chunk_id
      WHERE c.chunk_set_id=cs.chunk_set_id
    ) counts ON true
    LEFT JOIN LATERAL (
      SELECT status, error_code FROM rag.ingestion_job
      WHERE document_id=known.document_id AND space_id=$2 AND kind='ingest'
      ORDER BY created_at DESC, job_id DESC LIMIT 1
    ) job ON true
  `, [pins.map(pin => pin.documentId), SPACE.spaceId]));
  const byId = new Map(rows.map(row => [row.document_id, row]));
  return pins.map((pin: MvpSnapshotPin) => {
    const row = byId.get(pin.documentId);
    let snapshotAvailable = false;
    try {
      snapshotDirectory(directory, pin);
      snapshotAvailable = true;
    } catch (error) {
      if (!(error instanceof OpsError) || error.message !== 'SNAPSHOT_UNAVAILABLE') throw error;
    }
    return {
      sourceId: pin.sourceId,
      documentId: pin.documentId,
      title: row?.title ?? pin.title,
      officialSource: row?.uri ?? pin.canonicalUri,
      snapshotSource: pin.acquiredUri,
      currentVersionId: row?.version_id ?? null,
      publicationStatus: row?.published_at ? 'published' : 'unpublished',
      publishedAt: row?.published_at ?? null,
      publishedChunks: row?.chunks ?? 0,
      publishedVectors: row?.vectors ?? 0,
      lastIngestionJob: row?.job_status ? {
        status: row.job_status,
        failureCode: row.error_code && (jobFailureCodes.has(row.error_code) ? row.error_code : 'INGESTION_FAILED'),
      } : null,
      snapshotAvailable,
    };
  });
}
