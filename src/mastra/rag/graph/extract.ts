import { sha256 } from '../contracts/ids.ts';
import { normalizeLegalBlocks, type LegalBlock } from '../processing/legal.ts';
import { actIdentity, extractReferences, fold } from './references.ts';

const LOCATOR = /^([a-z0-9-]+(?::anexo1)?):art\d+(?:-[a-z])?(?::par(?:unico|\d+(?:-[a-z])?))?(?::inc\d+(?:-[a-z])?)?(?::ali[a-z])?$/;
const LEGAL_SEGMENT = /^(?:art|par|inc|ali)/;
const NODE_KINDS = {
  art: 'article', par: 'paragraph', inc: 'inciso', ali: 'alinea',
} as const;
type NodeKind = 'document' | 'version' | typeof NODE_KINDS[keyof typeof NODE_KINDS];

export type PublishedGraphInput = {
  document_id: string;
  source_id: string;
  version_id: string;
  chunk_set_id: string;
  title: string;
  normalized_text: string;
  normalized_sha256: string;
  chunk_count: number;
  chunks: {
    chunk_id: string;
    content: string;
    char_start: number;
    char_end: number;
    legal_unit_ids: readonly string[];
  }[];
};

type Node = { node_id: string; chunk_set_id: string; locator: string; kind: NodeKind };
type Unresolved = 'unknown_act' | 'missing_locator' | 'ambiguous_locator' | 'unsupported_syntax';
type Edge = {
  edge_id: string;
  from_node_id: string;
  to_node_id: string | null;
  kind: 'contains' | 'reference' | 'theme';
  evidence_start?: number;
  evidence_end?: number;
  target_start?: number;
  target_end?: number;
  term?: string;
  target_hint?: string;
  unresolved_reason?: Unresolved;
};
type Link = { node_id: string; chunk_set_id: string; chunk_id: string };

function fail(): never {
  throw new Error('KNOWLEDGE_GRAPH_INVALID_CATALOG');
}

function identity(...parts: unknown[]) {
  return sha256(JSON.stringify(parts));
}

// Recover legal block scopes from the existing E2 normalized text and cross-check
// every normative locator against the original S512 span membership.
export function readGraphBlocks(publication: Pick<PublishedGraphInput, 'normalized_text' | 'source_id'>): LegalBlock[] {
  const text = publication.normalized_text;
  const paragraphs = text.split('\n\n');
  const isAnnex = (line: string) => /^ANEXO(?:\s|$)/iu.test(line);
  const cut = paragraphs.findIndex(isAnnex);
  if (cut >= 0 && paragraphs.slice(cut + 1).some(isAnnex)) fail();
  const scopes = cut > 0 ? [paragraphs.slice(0, cut), paragraphs.slice(cut)] : [paragraphs];
  let offset = 0;
  return scopes.flatMap((scope, index) => {
    const parsed = normalizeLegalBlocks(scope.map(line => ({
      kind: isAnnex(line) ? 'heading' : 'text', text: line,
    })), { sourceId: publication.source_id });
    if (parsed.normalizedText !== scope.join('\n\n')) fail();
    const blockOffset = offset;
    offset += parsed.normalizedText.length + 2;
    const qualify = (locator: string) => index ? locator.replace(':', ':anexo1:') : locator;
    return parsed.blocks.map(block => ({
      ...block, start: block.start + blockOffset, end: block.end + blockOffset,
      locator: qualify(block.locator),
      articleLocator: block.articleLocator && qualify(block.articleLocator),
    }));
  });
}

function readPublication(publication: PublishedGraphInput) {
  const { document_id, version_id, chunk_set_id, normalized_text, chunks } = publication;
  if (sha256(normalized_text) !== publication.normalized_sha256 || chunks.length !== publication.chunk_count) fail();
  const nodes = new Map<string, Node>();
  const edges: Edge[] = [];
  const links: Link[] = [];
  function node(locator: string): Node {
    const existing = nodes.get(locator);
    if (existing) return existing;
    const segment = locator.split(':').at(-1)?.match(LEGAL_SEGMENT)?.[0] as keyof typeof NODE_KINDS | undefined;
    const kind = locator === '$document' ? 'document' : locator === '$version' ? 'version' : segment && NODE_KINDS[segment];
    if (!kind) fail();
    const value: Node = {
      node_id: identity('rag:kg:node:v1', document_id, kind === 'document' ? null : version_id, locator),
      chunk_set_id, locator, kind,
    };
    nodes.set(locator, value);
    if (kind !== 'document') {
      const parentLocator = kind === 'version' ? '$document' : kind === 'article'
        ? '$version' : locator.slice(0, locator.lastIndexOf(':'));
      const parent = node(parentLocator);
      edges.push(makeEdge({ from_node_id: parent.node_id, to_node_id: value.node_id, kind: 'contains' }));
    }
    return value;
  }
  node('$version');
  const blocks = readGraphBlocks(publication);
  const firstByLocator = new Map<string, LegalBlock>();
  for (const block of blocks) {
    if (LOCATOR.test(block.locator) && !firstByLocator.has(block.locator)) {
      firstByLocator.set(block.locator, block);
    }
  }
  let cursor = 0;
  for (const chunk of chunks) {
    const { char_start: start, char_end: end, chunk_id } = chunk;
    if (start < 0 || end > normalized_text.length || end <= start ||
        chunk.content.slice(-(end - start)) !== normalized_text.slice(start, end)) fail();
    while (blocks[cursor]?.end <= start) cursor++;
    const overlap = new Set<string>();
    for (let i = cursor; blocks[i]?.start < end; i++) {
      if (blocks[i].articleLocator) overlap.add(blocks[i].articleLocator!);
      overlap.add(blocks[i].locator);
    }
    for (const locator of chunk.legal_unit_ids) {
      if (!LOCATOR.test(locator)) {
        if (!/:(?:preambulo|heading)$/.test(locator)) fail();
        continue;
      }
      if (!overlap.has(locator) || !firstByLocator.has(locator)) fail();
      links.push({ node_id: node(locator).node_id, chunk_set_id, chunk_id });
    }
  }
  return { publication, nodes, edges, links, blocks, firstByLocator, act: actIdentity(publication.title) };
}
type Publication = ReturnType<typeof readPublication>;

function makeEdge(input: Omit<Edge, 'edge_id'>): Edge {
  return { ...input, edge_id: identity('rag:kg:edge:v1', input) };
}

function sameAct(identity: string, publication: Publication) {
  return publication.act === identity || publication.act?.replace(/:\d{4}$/, '') === identity;
}

function resolveReference(
  publications: Publication[], origin: Publication, block: LegalBlock,
  reference: ReturnType<typeof extractReferences>[number],
): { node?: Node; reason?: Unresolved; hint: string } {
  const article = reference.article ?? block.articleLocator?.split(':').at(-1);
  const suffix = [article, ...reference.subunit].join(':');
  const hint = [reference.act ?? reference.scope ?? 'local', reference.act && !reference.article ? '$version' : suffix].join('/');
  if (reference.unsupported) return { hint, reason: 'unsupported_syntax' };
  const targets = reference.act ? publications.filter(target => sameAct(reference.act!, target)) : [origin];
  if (!targets.length) return { hint, reason: 'unknown_act' };
  if (targets.length !== 1) return { hint, reason: 'ambiguous_locator' };
  if (reference.act && !reference.article) return { hint, node: targets[0].nodes.get('$version')! };
  const matches = [...targets[0].nodes.values()].filter(node => {
    const prefix = LOCATOR.exec(node.locator)?.[1];
    if (!prefix) return false;
    const inAnnex = prefix.endsWith(':anexo1');
    if (reference.scope && inAnnex !== (reference.scope === 'annex')) return false;
    if (!reference.act && !reference.scope && inAnnex !== block.locator.includes(':anexo1:')) return false;
    const parts = node.locator.slice(prefix.length + 1).split(':');
    if (parts[0] !== article) return false;
    if (!reference.subunit.length) return parts.length === 1;
    // An abbreviated inciso or alínea can omit an intermediate ancestor only
    // when the explicit device is unique within the selected article.
    return parts.at(-1) === reference.subunit.at(-1) &&
      reference.subunit.every(part => parts.includes(part));
  });
  return matches.length === 1 ? { hint, node: matches[0] }
    : { hint, reason: matches.length ? 'ambiguous_locator' : 'missing_locator' };
}

function referenceEdges(publications: Publication[]) {
  const edges: Edge[] = [];
  for (const source of publications) {
    for (const block of source.blocks) {
      const from = source.nodes.get(block.locator);
      if (!from) continue;
      for (const mention of extractReferences(block.text)) {
        const { hint, node, reason } = resolveReference(publications, source, block, mention);
        edges.push(makeEdge({
          from_node_id: from.node_id, to_node_id: node?.node_id ?? null, kind: 'reference',
          evidence_start: block.start + mention.start, evidence_end: block.start + mention.end,
          target_hint: hint, ...(reason ? { unresolved_reason: reason } : {}),
        }));
      }
    }
  }
  return edges;
}

function themeEdges(publications: Publication[]) {
  const out: Edge[] = [];
  for (const source of publications) {
    for (const [locator, block] of source.firstByLocator) {
      const from = source.nodes.get(locator);
      if (from?.kind !== 'inciso' || !block.articleLocator ||
          !/\b(?:considera(?:m)?-se|seguintes definições)\b/iu.test(source.firstByLocator.get(block.articleLocator)?.text ?? '')) continue;
      const match = /^[ivxlcdm]+(?:-[a-z])?\s*[-–—]\s+([\p{L}][\p{L} -]{3,79}):/iu.exec(block.text);
      const term = match?.[1].trim();
      if (!term || term.split(/\s+/).length < 2) continue;
      const pattern = new RegExp('(?<![\\p{L}\\p{N}])' + term + '(?![\\p{L}\\p{N}])', 'iu');
      const start = block.start + match![0].indexOf(term);
      for (const target of publications) {
        const seen = new Set<string>();
        for (const usage of target.blocks) {
          const to = target.nodes.get(usage.locator);
          if (!to || seen.has(to.node_id) ||
              (source === target && usage.articleLocator === block.articleLocator)) continue;
          const found = pattern.exec(usage.text);
          if (!found) continue;
          seen.add(to.node_id);
          out.push(makeEdge({
            from_node_id: from.node_id, to_node_id: to.node_id, kind: 'theme', term: fold(term),
            evidence_start: start, evidence_end: start + term.length,
            target_start: usage.start + found.index, target_end: usage.start + found.index + found[0].length,
          }));
        }
      }
    }
  }
  return out;
}

function countBy<T extends { kind: string }>(rows: T[]) {
  const counts: Record<string, number> = {};
  for (const { kind } of rows) counts[kind] = (counts[kind] ?? 0) + 1;
  return counts;
}

export function extractGraph(inputs: PublishedGraphInput[]) {
  inputs = [...inputs].sort((a, b) => a.document_id.localeCompare(b.document_id));
  const publications = inputs.map(readPublication);
  const nodes = publications.flatMap(item => [...item.nodes.values()]);
  const links = publications.flatMap(item => item.links);
  const edges = [...publications.flatMap(item => item.edges), ...referenceEdges(publications), ...themeEdges(publications)];
  const scope = inputs.map(({ chunk_set_id, document_id, version_id, source_id }) =>
    ({ chunk_set_id, document_id, version_id, source_id }));
  const fingerprint = identity('rag:kg:build:v1', scope, inputs.map(input => input.normalized_sha256), nodes, edges, links);
  const references = edges.filter(edge => edge.kind === 'reference');
  const unresolvedReferences = references.flatMap(edge => edge.unresolved_reason ? [edge.unresolved_reason] : []);
  const unresolvedByReason: Record<string, number> = {};
  for (const reason of unresolvedReferences) unresolvedByReason[reason] = (unresolvedByReason[reason] ?? 0) + 1;
  const nodeById = new Map(nodes.map(node => [node.node_id, node]));
  const crossDocument = references.filter(edge => edge.to_node_id &&
    nodeById.get(edge.from_node_id)?.chunk_set_id !== nodeById.get(edge.to_node_id)?.chunk_set_id).length;
  return {
    scope, nodes, edges, links, fingerprint,
    summary: {
      publications: scope.map(({ source_id, document_id, version_id, chunk_set_id }) =>
        ({ sourceId: source_id, documentId: document_id, versionId: version_id, chunkSetId: chunk_set_id })),
      fingerprint, nodes: countBy(nodes), relations: countBy(edges), chunkLinks: links.length,
      references: {
        resolved: references.length - unresolvedReferences.length, unresolved: unresolvedReferences.length,
        unresolvedByReason, crossDocument,
      },
    },
  };
}
