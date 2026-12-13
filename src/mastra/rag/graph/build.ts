import { E2_S512_PROFILE } from '../embeddings/measured-preflight.ts';
import { SPACE } from '../ingestion/catalog.ts';
import { withTransaction, type Pool, type Transaction } from '../ingestion/database.ts';
import { tokenGridPipelineProfile } from '../processing/token-grid.ts';
import { VISIBLE_PUBLICATION, VISIBLE_SCOPE } from '../retrieval/catalog.ts';
import { extractGraph, type PublishedGraphInput } from './extract.ts';

async function readGraph(tx: Transaction, lockPublications = false) {
  const profile = tokenGridPipelineProfile({ extractor: 'dou-html@2' }, E2_S512_PROFILE);
  const { rows } = await tx.query<PublishedGraphInput>(`
    WITH publications AS (
      SELECT d.document_id, d.source_id, d.title, cs.version_id, cs.chunk_set_id,
        cs.normalized_text, cs.normalized_sha256, cs.chunk_count
      ${VISIBLE_PUBLICATION} ${VISIBLE_SCOPE}
      AND cs.pipeline_profile->'chunker'=$5::jsonb AND cs.pipeline_profile->>'normalizer'=$6
      ${lockPublications ? 'ORDER BY p.document_id FOR SHARE OF p' : ''}
    )
    SELECT p.*, coalesce(c.chunks, '[]'::jsonb) AS chunks
    FROM publications p
    LEFT JOIN LATERAL (
      SELECT jsonb_agg(jsonb_build_object(
        'chunk_id', c.chunk_id, 'content', c.content, 'char_start', c.char_start,
        'char_end', c.char_end, 'legal_unit_ids', c.legal_unit_ids
      ) ORDER BY c.ordinal) AS chunks FROM rag.chunk c WHERE c.chunk_set_id=p.chunk_set_id
    ) c ON true
    ORDER BY p.document_id
  `, [SPACE.spaceId, 'public', null, null, JSON.stringify(profile.chunker), profile.normalizer]);
  return extractGraph(rows);
}

export async function previewKnowledgeGraph(pool: Pool) {
  return (await readGraph(pool)).summary;
}

export async function persistKnowledgeGraph(pool: Pool, fingerprint: string, signal?: AbortSignal) {
  return withTransaction(pool, async tx => {
    await tx.query("SELECT pg_advisory_xact_lock(hashtextextended('rag:knowledge-graph:s512', 0))");
    const graph = await readGraph(tx, true);
    signal?.throwIfAborted();
    if (graph.fingerprint !== fingerprint) throw new Error('KNOWLEDGE_GRAPH_PREVIEW_CHANGED');
    const { rows } = await tx.query<{ chunk_set_id: string; fingerprint: string }>(
      'SELECT chunk_set_id, fingerprint FROM rag.knowledge_graph_publication',
    );
    if (rows.length === graph.scope.length && rows.every(row =>
      row.fingerprint === fingerprint && graph.scope.some(item => item.chunk_set_id === row.chunk_set_id))) {
      return { ...graph.summary, outcome: 'no_op' as const };
    }

    await tx.query('DELETE FROM rag.knowledge_graph_publication');
    await tx.query(`
      INSERT INTO rag.knowledge_graph_publication (chunk_set_id, document_id, version_id, fingerprint)
      SELECT chunk_set_id, document_id, version_id, $2 FROM jsonb_to_recordset($1)
      AS p(chunk_set_id text, document_id text, version_id text)
    `, [JSON.stringify(graph.scope), fingerprint]);
    await tx.query(`
      INSERT INTO rag.knowledge_graph_node (node_id, chunk_set_id, locator, kind)
      SELECT node_id, chunk_set_id, locator, kind FROM jsonb_to_recordset($1)
      AS n(node_id text, chunk_set_id text, locator text, kind text)
    `, [JSON.stringify(graph.nodes)]);
    await tx.query(`
      INSERT INTO rag.knowledge_graph_chunk (node_id, chunk_set_id, chunk_id)
      SELECT node_id, chunk_set_id, chunk_id FROM jsonb_to_recordset($1)
      AS c(node_id text, chunk_set_id text, chunk_id text)
    `, [JSON.stringify(graph.links)]);
    await tx.query(`
      INSERT INTO rag.knowledge_graph_edge (
        edge_id, from_node_id, to_node_id, kind, evidence_start, evidence_end,
        target_start, target_end, term, target_hint, unresolved_reason)
      SELECT edge_id, from_node_id, to_node_id, kind, evidence_start, evidence_end,
        target_start, target_end, term, target_hint, unresolved_reason
      FROM jsonb_to_recordset($1) AS e(
        edge_id text, from_node_id text, to_node_id text, kind text, evidence_start int, evidence_end int,
        target_start int, target_end int, term text, target_hint text, unresolved_reason text)
    `, [JSON.stringify(graph.edges)]);
    signal?.throwIfAborted();
    return { ...graph.summary, outcome: 'persisted' as const };
  });
}
