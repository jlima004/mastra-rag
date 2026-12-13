import { withTransaction, type Pool, type Transaction } from '../ingestion/database.ts';
import {
  CATALOG_CHUNK_JOINS, CATALOG_COLUMNS, VISIBLE_PUBLICATION, VISIBLE_SCOPE,
  catalogCandidate, type CatalogChunk, type RetrievalResult, type RetrievalScope,
} from '../retrieval/catalog.ts';
import { fold } from './references.ts';

const MAX_SEEDS_PER_GROUP = 12;
const MIN_VECTOR_HEAD = 8;
const MAX_ROUND_NODES = 24;
const MAX_GRAPH_CHUNKS = 6;
const MAX_DEPTH = 2;
const EDGE_BOOST = { reference: 0.10, contains: 0.06, theme: 0.045 } as const;

const ACTIVE_GRAPH = `
  SELECT g.chunk_set_id
  ${VISIBLE_PUBLICATION}
  JOIN rag.knowledge_graph_publication g
    ON (g.chunk_set_id,g.document_id,g.version_id)=(cs.chunk_set_id,cs.document_id,cs.version_id)
  ${VISIBLE_SCOPE}
`;
const LEGAL_NODES = `
  SELECT n.node_id, n.chunk_set_id
  FROM rag.knowledge_graph_node n JOIN active_graph USING (chunk_set_id)
  WHERE n.kind IN ('article','paragraph','inciso','alinea')
`;

type Seed = { chunkId: string; nodeId: string };
type Neighbor = {
  edgeId: string; fromNodeId: string; toNodeId: string;
  kind: keyof typeof EDGE_BOOST; direction: 'forward' | 'reverse';
};
type Traversal = Neighbor & { depth: number };
type Expanded = { chunkId: string; nodeId: string; score: number; rankScore: number; depth: number };

export type GraphDiagnostic = {
  initial: { chunkId: string; score: number }[];
  seeds: Seed[];
  traversed: Traversal[];
  expanded: (Expanded & { outcome: 'selected' | 'duplicate' | 'similarity' | 'candidate_limit' })[];
  final: string[];
};

async function readSeeds(tx: Transaction, scope: RetrievalScope, candidates: RetrievalResult[]) {
  return (await tx.query<Seed>(`
    WITH active_graph AS (${ACTIVE_GRAPH}), ranked_seeds AS (
      SELECT DISTINCT ON (n.node_id) v.chunk_id, n.node_id, n.kind, n.locator, v.ord
      FROM unnest($5::text[]) WITH ORDINALITY AS v(chunk_id, ord)
      JOIN LATERAL (
        SELECT graph_node.node_id, graph_node.kind, graph_node.locator
        FROM rag.knowledge_graph_chunk k JOIN active_graph g ON g.chunk_set_id=k.chunk_set_id
        JOIN rag.knowledge_graph_node graph_node ON graph_node.node_id=k.node_id
        WHERE k.chunk_id=v.chunk_id
        AND graph_node.kind IN ('paragraph','inciso','alinea','article')
        ORDER BY (graph_node.kind='article') DESC, graph_node.locator
        LIMIT 4
      ) n ON true
      ORDER BY n.node_id, v.ord
    ), limited AS (
      SELECT *, row_number() OVER (PARTITION BY (kind='article') ORDER BY ord, locator) AS seed_rank
      FROM ranked_seeds
    )
    SELECT chunk_id AS "chunkId", node_id AS "nodeId" FROM limited
    WHERE seed_rank<=$6 ORDER BY ord, (kind='article') DESC, locator
  `, [...scope, candidates.map(candidate => candidate.chunkId), MAX_SEEDS_PER_GROUP])).rows;
}

async function readNeighbors(tx: Transaction, scope: RetrievalScope, frontier: string[], query: string, visited: Set<string>) {
  return (await tx.query<Neighbor>(`
    WITH active_graph AS (${ACTIVE_GRAPH}), legal_nodes AS (${LEGAL_NODES})
    SELECT n.edge_id AS "edgeId", f.node_id AS "fromNodeId", n.other AS "toNodeId", n.kind, n.direction
    FROM unnest($5::text[]) WITH ORDINALITY AS f(node_id, ord)
    JOIN legal_nodes origin ON origin.node_id=f.node_id
    JOIN LATERAL (
      SELECT e.edge_id, e.other, e.kind, e.direction,
        ROW_NUMBER() OVER (ORDER BY CASE
          WHEN e.kind='reference' AND related.chunk_set_id<>origin.chunk_set_id THEN 0
          WHEN e.kind='reference' AND e.direction='forward' THEN 1
          WHEN e.kind='contains' AND e.direction='reverse' THEN 2
          WHEN e.kind='theme' AND related.chunk_set_id<>origin.chunk_set_id THEN 3
          WHEN e.kind='theme' THEN 4
          WHEN e.kind='contains' THEN 5
          ELSE 6 END, length(e.term) DESC NULLS LAST, e.edge_id) AS priority
      FROM (
        SELECT edge_id, kind, term, to_node_id AS other, 'forward'::text AS direction
        FROM rag.knowledge_graph_edge WHERE from_node_id=f.node_id
        UNION ALL
        SELECT edge_id, kind, term, from_node_id AS other, 'reverse'::text AS direction
        FROM rag.knowledge_graph_edge WHERE to_node_id=f.node_id
      ) e
      JOIN legal_nodes related ON related.node_id=e.other
      WHERE NOT (e.other=ANY($7::text[])) AND (e.kind<>'theme' OR
        strpos($6, ' ' || regexp_replace(e.term,'[^a-z0-9]+',' ','g') || ' ')>0)
      ORDER BY priority LIMIT 4
    ) n ON true
    ORDER BY n.priority, f.ord
  `, [...scope, frontier, ' ' + fold(query).replace(/[^a-z0-9]+/g, ' ').trim() + ' ', [...visited]])).rows;
}

async function readGraphChunks(
  tx: Transaction, scope: RetrievalScope, traversed: Traversal[], queryVector: number[],
) {
  const { rows } = await tx.query<{ chunk_id: string; node_id: string; score: number }>(`
    WITH active_graph AS (${ACTIVE_GRAPH})
    SELECT c.chunk_id, node.node_id, c.score
    FROM unnest($5::text[]) AS node(node_id)
    JOIN LATERAL (
      SELECT k.chunk_id, 1 - (v.embedding OPERATOR(extensions.<=>) $6::extensions.vector) AS score
      FROM rag.knowledge_graph_chunk k
      JOIN active_graph g ON g.chunk_set_id=k.chunk_set_id
      JOIN rag.chunk c ON (c.chunk_id,c.chunk_set_id)=(k.chunk_id,k.chunk_set_id)
      JOIN rag.chunk_set cs ON cs.chunk_set_id=k.chunk_set_id
      JOIN rag.chunks_te3s_1536_v1 v ON v.namespace=$2 AND v.vector_id=k.chunk_id
      WHERE k.node_id=node.node_id
        AND v.metadata->>'chunk_id'=k.chunk_id AND v.metadata->>'chunk_set_id'=k.chunk_set_id
        AND v.metadata->>'document_id'=cs.document_id
      ORDER BY score DESC NULLS LAST, k.chunk_id LIMIT 3
    ) c ON true
  `, [...scope, traversed.map(path => path.toNodeId), JSON.stringify(queryVector)]);
  const byNode = new Map(traversed.map(edge => [edge.toNodeId, edge]));
  return rows.flatMap(row => {
    if (!Number.isFinite(row.score)) return [];
    const path = byNode.get(row.node_id)!;
    const score = Math.max(-1, Math.min(1, row.score));
    return [{
      chunkId: row.chunk_id, nodeId: row.node_id, score,
      rankScore: score + EDGE_BOOST[path.kind] / path.depth, depth: path.depth,
    }];
  }).sort((a, b) => b.rankScore - a.rankScore || a.chunkId.localeCompare(b.chunkId) || a.nodeId.localeCompare(b.nodeId));
}

export async function expandGraph({
  pool, scope, query, queryVector, candidates, topK, signal,
}: {
  pool: Pool; scope: RetrievalScope; query: string; queryVector: number[];
  candidates: RetrievalResult[]; topK: number; signal: AbortSignal;
}): Promise<{ results: RetrievalResult[]; graph: GraphDiagnostic }> {
  return withTransaction(pool, async tx => {
    await tx.query('SET TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY');
    const seeds = await readSeeds(tx, scope, candidates);
    const traversed: Traversal[] = [];
    let frontier = [...new Set(seeds.map(seed => seed.nodeId))];
    const visited = new Set(frontier);
    for (let depth = 1; depth <= MAX_DEPTH && frontier.length; depth++) {
      signal.throwIfAborted();
      const neighbors = await readNeighbors(tx, scope, frontier, query, visited);
      frontier = [];
      for (const neighbor of neighbors) {
        if (visited.has(neighbor.toNodeId)) continue;
        traversed.push({ ...neighbor, depth });
        visited.add(neighbor.toNodeId);
        frontier.push(neighbor.toNodeId);
        if (frontier.length === MAX_ROUND_NODES) break;
      }
    }
    const candidateIds = candidates.map(candidate => candidate.chunkId);
    const expanded = traversed.length
      ? await readGraphChunks(tx, scope, traversed, queryVector)
      : [];
    signal.throwIfAborted();

    // Validate the final vector and graph candidates against one publication snapshot.
    const { rows } = await tx.query<CatalogChunk>(`
      SELECT ${CATALOG_COLUMNS} ${VISIBLE_PUBLICATION} ${CATALOG_CHUNK_JOINS}
      ${VISIBLE_SCOPE} AND c.chunk_id=ANY($5::text[])
    `, [...scope, [...new Set([...candidateIds, ...expanded.map(chunk => chunk.chunkId)])]]);
    const visible = new Map(rows.map(row => [row.chunk_id, row]));
    const initial = new Map(candidates.flatMap(candidate => visible.has(candidate.chunkId) ? [[candidate.chunkId, candidate] as const] : []));
    const scoreFloor = Math.min(...[...initial.values()].map(candidate => candidate.score)) - 0.10;
    const additions = new Map<string, Expanded>();
    const boosts = new Map<string, number>();
    for (const chunk of expanded) {
      if (initial.has(chunk.chunkId)) {
        const bonus = chunk.rankScore - chunk.score;
        boosts.set(chunk.chunkId, Math.max(bonus, boosts.get(chunk.chunkId) ?? 0));
      } else if (initial.size && visible.has(chunk.chunkId) && chunk.score >= scoreFloor &&
          !additions.has(chunk.chunkId) && additions.size < MAX_GRAPH_CHUNKS) {
        additions.set(chunk.chunkId, chunk);
      }
    }
    const protectedCount = Math.min(MIN_VECTOR_HEAD, topK);
    const vector = [...initial.values()];
    const tail = [
      ...vector.slice(protectedCount).map(candidate => ({
        chunkId: candidate.chunkId, score: candidate.score,
        rankScore: candidate.score + (boosts.get(candidate.chunkId) ?? 0),
      })),
      ...additions.values(),
    ].sort((a, b) => b.rankScore - a.rankScore ||
      (initial.get(a.chunkId)?.rank ?? Infinity) - (initial.get(b.chunkId)?.rank ?? Infinity) ||
      a.chunkId.localeCompare(b.chunkId));
    const selected = [...vector.slice(0, protectedCount), ...tail].slice(0, topK);
    const final = new Set(selected.map(candidate => candidate.chunkId));
    const graph: GraphDiagnostic = {
      initial: candidates.map(({ chunkId, score }) => ({ chunkId, score })),
      seeds, traversed,
      expanded: expanded.map(chunk => ({
        ...chunk,
        outcome: initial.has(chunk.chunkId) || (additions.has(chunk.chunkId) && additions.get(chunk.chunkId) !== chunk)
          ? 'duplicate' : chunk.score < scoreFloor ? 'similarity'
            : final.has(chunk.chunkId) ? 'selected' : 'candidate_limit',
      })),
      final: [...final],
    };
    return {
      results: selected.map((candidate, index) => catalogCandidate(visible.get(candidate.chunkId)!, candidate.score, index + 1)),
      graph,
    };
  });
}
