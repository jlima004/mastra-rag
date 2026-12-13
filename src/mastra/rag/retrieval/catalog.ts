const ARTICLE = /^(.+:art\d+(?:-[a-z])?)(?::|$)/;

export type CatalogChunk = {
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

export const VISIBLE_PUBLICATION = `
  FROM rag.document_publication p
  JOIN rag.index_build b USING (chunk_set_id, space_id)
  JOIN rag.embedding_space e USING (space_id)
  JOIN rag.document d ON d.document_id=p.document_id
  JOIN rag.source s ON (s.tenant_id,s.source_id)=(d.tenant_id,d.source_id)
  JOIN rag.chunk_set cs ON (cs.document_id,cs.chunk_set_id)=(p.document_id,p.chunk_set_id)`;
export const VISIBLE_SCOPE = `
  WHERE p.space_id=$1 AND d.tenant_id=$2 AND e.status='active' AND b.status='published'
    AND d.deleted_at IS NULL AND s.deleted_at IS NULL
    AND ($3::text[] IS NULL OR d.source_id=ANY($3))
    AND ($4::text[] IS NULL OR d.document_id=ANY($4))`;
export const CATALOG_COLUMNS = `
  c.chunk_id, c.chunk_set_id, c.content, c.char_start, c.char_end,
  c.legal_unit_ids, c.heading_path, d.source_id, d.document_id, d.title,
  v.version_id, v.final_uri, v.fetched_at`;
export const CATALOG_CHUNK_JOINS = `
  JOIN rag.chunk c ON c.chunk_set_id=cs.chunk_set_id
  JOIN rag.document_version v ON (v.document_id,v.version_id)=(cs.document_id,cs.version_id)`;

export type RetrievalScope = [spaceId: string, namespace: 'public', sourceIds: string[] | null, documentIds: string[] | null];

export function catalogCandidate(row: CatalogChunk, score: number, rank: number) {
  return {
    chunkId: row.chunk_id, rank, score: Math.max(-1, Math.min(1, score)),
    // The UTF-16 span counts only the body, including when the stored chunk has a rendered header.
    text: row.content.slice(-(row.char_end - row.char_start)),
    citation: {
      sourceId: row.source_id, documentId: row.document_id, versionId: row.version_id,
      title: row.title, headingPath: row.heading_path, legalUnitIds: row.legal_unit_ids,
      articleIds: [...new Set(row.legal_unit_ids.flatMap(id => ARTICLE.exec(id)?.[1] ?? []))],
      locator: { charStart: row.char_start, charEnd: row.char_end },
      url: row.final_uri, fetchedAt: row.fetched_at.toISOString(),
    },
  };
}

export type RetrievalResult = ReturnType<typeof catalogCandidate>;
