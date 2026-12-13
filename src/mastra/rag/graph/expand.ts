import { withTransaction, type Pool, type Transaction } from '../ingestion/database.ts';
import {
  CATALOG_CHUNK_JOINS, CATALOG_COLUMNS, VISIBLE_PUBLICATION, VISIBLE_SCOPE,
  catalogCandidate, type CatalogChunk, type RetrievalResult, type RetrievalScope,
} from '../retrieval/catalog.ts';
import { rankComplementary, type QuestionRelevance } from '../retrieval/refine.ts';
import { readGraphBlocks } from './extract.ts';
import { fold } from './references.ts';

const MAX_SEEDS_PER_GROUP = 12;
const MAX_ROUND_NODES = 24;
const MAX_DEPTH = 2;
const EDGE_BOOST = { reference: 0.065, contains: 0.035, theme: 0.045 } as const;

const ACTIVE_GRAPH = `
  SELECT g.chunk_set_id, cs.normalized_text, d.source_id, d.title
  ${VISIBLE_PUBLICATION}
  JOIN rag.knowledge_graph_publication g
    ON (g.chunk_set_id,g.document_id,g.version_id)=(cs.chunk_set_id,cs.document_id,cs.version_id)
  ${VISIBLE_SCOPE}
`;

type Seed = { chunkId: string; nodeId: string };
type Node = { chunk_set_id: string; locator: string; kind: string };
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

const provisionKey = (node: Pick<Node, 'chunk_set_id' | 'locator'>) => node.chunk_set_id + ':' + node.locator;

async function readRelevance(tx: Transaction, scope: RetrievalScope, relevance: QuestionRelevance) {
  const { rows } = await tx.query<{
    chunk_set_id: string; normalized_text: string; source_id: string; title: string;
  }>(ACTIVE_GRAPH, scope);
  const scores = new Map<string, number>();
  const versionArticles: string[] = [];
  for (const row of rows) {
    const articles = new Map<string, number>();
    for (const block of readGraphBlocks(row)) {
      if (!block.articleLocator) continue;
      const key = provisionKey({ ...row, locator: block.locator });
      const score = relevance.overlap(block.text) + (relevance.namesProvision(block.locator, row.title) ? 1 : 0);
      scores.set(key, Math.max(score, scores.get(key) ?? 0));
      articles.set(block.articleLocator, Math.max(score, articles.get(block.articleLocator) ?? 0));
    }
    versionArticles.push(...[...articles].filter(([, score]) => score >= 0.25)
      .sort((a, b) => b[1] - a[1]).slice(0, 2)
      .map(([locator]) => provisionKey({ ...row, locator })));
  }
  return { scores, versionArticles };
}

async function readSeeds(
  tx: Transaction, scope: RetrievalScope, candidates: RetrievalResult[], scores: Map<string, number>,
  relevance: QuestionRelevance,
) {
  const primary = candidates[0];
  const eligible = candidates.filter(hit => {
    const overlap = relevance.overlap(hit.text);
    return hit.citation.documentId === primary.citation.documentId || relevance.mentions(hit.citation.title) ||
      overlap >= (relevance.namesAct ? 0.25 : 0.15) ||
      (!relevance.namesAct && overlap > 0 && hit.score >= primary.score - 0.15);
  });
  const { rows } = await tx.query<Seed & Node & { ord: number }>(`
    WITH active_graph AS (${ACTIVE_GRAPH})
    SELECT v.chunk_id AS "chunkId", n.node_id AS "nodeId", n.chunk_set_id, n.kind, n.locator, v.ord::int
    FROM unnest($5::text[]) WITH ORDINALITY AS v(chunk_id, ord)
    JOIN rag.knowledge_graph_chunk k ON k.chunk_id=v.chunk_id
    JOIN active_graph g ON g.chunk_set_id=k.chunk_set_id
    JOIN rag.knowledge_graph_node n ON n.node_id=k.node_id
    WHERE n.kind IN ('article','paragraph','inciso','alinea')
    ORDER BY v.ord, n.locator
  `, [...scope, eligible.map(candidate => candidate.chunkId)]);
  const seen = new Set<string>();
  const unique = rows.filter(row => {
    if (seen.has(row.nodeId)) return false;
    seen.add(row.nodeId);
    return true;
  });
  function select(articles: boolean) {
    const groups = new Map<string, typeof unique>();
    for (const row of unique) {
      if ((row.kind === 'article') !== articles || (!articles && !scores.get(provisionKey(row)))) continue;
      const group = groups.get(row.chunk_set_id) ?? [];
      group.push(row);
      groups.set(row.chunk_set_id, group);
    }
    const ranked = [...groups.values()].flatMap(group => group
      .sort((a, b) => {
        const advantage = (row: typeof a) => (scores.get(provisionKey(row)) ?? 0) - row.ord * 0.025;
        return advantage(b) - advantage(a) || a.ord - b.ord || a.locator.localeCompare(b.locator);
      }).map((row, index) => ({ row, index })));
    return ranked.sort((a, b) => a.index - b.index || a.row.ord - b.row.ord)
      .slice(0, MAX_SEEDS_PER_GROUP).map(({ row: { chunkId, nodeId } }) => ({ chunkId, nodeId }));
  }
  return [...select(true), ...select(false)];
}

async function readNeighbors(
  tx: Transaction, scope: RetrievalScope, frontier: string[], query: string, visited: Set<string>,
  scores: Map<string, number>, versionArticles: string[], depth: number,
) {
  const { rows } = await tx.query<Neighbor & Omit<Node, 'kind'> & { origin_kind: string; cross_act: boolean; ord: number }>(`
    WITH active_graph AS (${ACTIVE_GRAPH}), active_nodes AS (
      SELECT n.node_id, n.chunk_set_id, n.kind, n.locator
      FROM rag.knowledge_graph_node n JOIN active_graph USING (chunk_set_id)
      WHERE n.kind <> 'document'
    )
    SELECT e.edge_id AS "edgeId", f.node_id AS "fromNodeId", e.other AS "toNodeId", e.kind, e.direction,
      related.locator, related.chunk_set_id, origin.kind AS origin_kind,
      related.chunk_set_id<>origin.chunk_set_id AS cross_act, f.ord::int
    FROM unnest($5::text[]) WITH ORDINALITY AS f(node_id, ord)
    JOIN active_nodes origin ON origin.node_id=f.node_id
    CROSS JOIN LATERAL (
      SELECT edge_id, kind, term, to_node_id AS other, 'forward'::text AS direction
      FROM rag.knowledge_graph_edge WHERE from_node_id=f.node_id
      UNION ALL
      SELECT edge_id, kind, term, from_node_id AS other, 'reverse'::text AS direction
      FROM rag.knowledge_graph_edge WHERE to_node_id=f.node_id
    ) e
    JOIN active_nodes related ON related.node_id=e.other
    WHERE NOT (e.other=ANY($7::text[])) AND (e.kind<>'theme' OR
        strpos($6, ' ' || regexp_replace(e.term,'[^a-z0-9]+',' ','g') || ' ')>0)
      AND CASE
        WHEN origin.kind='version' THEN e.kind='contains' AND e.direction='forward'
          AND related.kind='article' AND (related.chunk_set_id || ':' || related.locator)=ANY($8::text[])
        WHEN related.kind='version' THEN $9=1 AND e.kind='reference' AND e.direction='forward'
          AND EXISTS (SELECT 1 FROM unnest($8::text[]) qualified(key)
            WHERE starts_with(qualified.key, related.chunk_set_id || ':'))
        ELSE true
      END
  `, [...scope, frontier, ' ' + fold(query).replace(/[^a-z0-9]+/g, ' ').trim() + ' ', [...visited], versionArticles, depth]);

  const perOrigin = new Map<string, { edge: Neighbor; priority: number; ord: number }[]>();
  for (const { edgeId, fromNodeId, toNodeId, kind, direction, origin_kind, cross_act, ord, ...target } of rows) {
    const overlap = scores.get(provisionKey(target)) ?? 0;
    const down = kind === 'contains' && direction === 'forward';
    if (down && origin_kind !== 'version' && !overlap) continue;
    if (kind === 'reference' && direction === 'reverse' && !overlap) continue;
    const base = kind === 'reference' ? (direction === 'forward' ? 5 : 2.5)
      : kind === 'theme' ? 4 : down ? 2 : 3;
    const priority = base + 4 * overlap + (cross_act && overlap ? 1 : 0);
    const group = perOrigin.get(fromNodeId) ?? [];
    group.push({ edge: { edgeId, fromNodeId, toNodeId, kind, direction }, priority, ord });
    perOrigin.set(fromNodeId, group);
  }
  const compare = (a: { edge: Neighbor; priority: number; ord: number }, b: typeof a) =>
    b.priority - a.priority || a.ord - b.ord || a.edge.edgeId.localeCompare(b.edge.edgeId);
  return [...perOrigin.values()].flatMap(group => group.sort(compare).slice(0, 4)
    .map((neighbor, index) => ({ ...neighbor, priority: neighbor.priority - index })))
    .sort(compare).map(({ edge }) => edge);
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
  pool, scope, query, relevance, queryVector, candidates, topK, signal,
}: {
  pool: Pool; scope: RetrievalScope; query: string; relevance: QuestionRelevance; queryVector: number[];
  candidates: RetrievalResult[]; topK: number; signal: AbortSignal;
}): Promise<{ results: RetrievalResult[]; graph: GraphDiagnostic }> {
  return withTransaction(pool, async tx => {
    await tx.query('SET TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY');
    const { scores, versionArticles } = await readRelevance(tx, scope, relevance);
    const seeds = await readSeeds(tx, scope, candidates, scores, relevance);
    const traversed: Traversal[] = [];
    let frontier = [...new Set(seeds.map(seed => seed.nodeId))];
    const visited = new Set(frontier);
    for (let depth = 1; depth <= MAX_DEPTH && frontier.length; depth++) {
      signal.throwIfAborted();
      const neighbors = await readNeighbors(tx, scope, frontier, query, visited, scores, versionArticles, depth);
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
    const irrelevant = new Set<string>();
    for (const chunk of expanded) {
      const row = visible.get(chunk.chunkId);
      if (!initial.size || initial.has(chunk.chunkId) || !row || additions.has(chunk.chunkId)) continue;
      const text = row.content.slice(-(row.char_end - row.char_start));
      const overlap = relevance.overlap(text);
      const named = row.legal_unit_ids.some(id => relevance.namesProvision(id, row.title));
      const threshold = relevance.namesAct && !relevance.mentions(row.title) ? 0.30 : 0.15;
      if (chunk.score < scoreFloor || (!named && overlap < threshold)) {
        irrelevant.add(chunk.chunkId);
      } else {
        additions.set(chunk.chunkId, chunk);
      }
    }
    const selected = additions.size ? rankComplementary([
      ...initial.values(),
      ...[...additions.values()].map(chunk => catalogCandidate(visible.get(chunk.chunkId)!, chunk.score, Infinity)),
    ], relevance, topK,
    new Map([...additions.values()].map(chunk => [chunk.chunkId, chunk.rankScore - chunk.score])),
    new Set(initial.keys())) : [...initial.values()].map((candidate, index) => ({ ...candidate, rank: index + 1 }));
    const final = new Set(selected.map(candidate => candidate.chunkId));
    const graph: GraphDiagnostic = {
      initial: candidates.map(({ chunkId, score }) => ({ chunkId, score })),
      seeds, traversed,
      expanded: expanded.map(chunk => ({
        ...chunk,
        outcome: initial.has(chunk.chunkId) || (additions.has(chunk.chunkId) && additions.get(chunk.chunkId) !== chunk)
          ? 'duplicate' : irrelevant.has(chunk.chunkId) ? 'similarity'
            : final.has(chunk.chunkId) ? 'selected' : 'candidate_limit',
      })),
      final: [...final],
    };
    return {
      results: selected,
      graph,
    };
  });
}
