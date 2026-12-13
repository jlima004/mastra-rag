import type { retrievePublishedChunks } from '../retrieval/retrieve.ts';
import { type EvidenceInput, MAX_EXCERPTS } from './generation.ts';

export const INSUFFICIENT_CONTEXT = 'O contexto recuperado é insuficiente para responder à pergunta.';
export const PARTIAL_CONTEXT = 'Resposta parcial. Há pontos identificados ou referências propostas sem sustentação documental validada.';

type RetrievalResult = Awaited<ReturnType<typeof retrievePublishedChunks>>['results'][number];

function escapeMarkdown(text: string): string {
  return text.replace(/[\r\n\t]+/g, ' ').replace(/[\\`*_{}\[\]()<>#+.!|~:\-]/g, '\\$&');
}

function citationLabel(hit: RetrievalResult) {
  const { title, articleIds, url: sourceUrl, locator } = hit.citation;
  const url = URL.canParse(sourceUrl) ? new URL(sourceUrl) : undefined;
  if (url?.protocol !== 'https:' || url.username || url.password ||
      !Number.isSafeInteger(locator.charStart) || !Number.isSafeInteger(locator.charEnd) ||
      locator.charStart < 0 || locator.charEnd - locator.charStart !== hit.text.length) return;

  const articles = articleIds.map(id => {
    const number = /:art(\d+(?:-[a-z])?)$/.exec(id)?.[1];
    return number ? `${id.includes(':anexo1:') ? 'Anexo, ' : ''}art. ${number}` : '';
  });
  if (!articles.length || articles.some(article => !article)) return;
  const label = articles.length === 1 ? articles[0] : `artigos no trecho (${articles.join('; ')})`;
  return `**${escapeMarkdown(title)}** · ${escapeMarkdown(label)} · [Fonte oficial](<${url.href}>)`;
}

type Passage = {
  chunkId: string; charStart: number; charEnd: number; rendered: string; key: string;
  provision: string; articleOpening: boolean;
};

export function prepareEvidence(hits: RetrievalResult[]) {
  const trechos: EvidenceInput['trechos'] = [];
  const byId = new Map<number, Passage>();
  const retrieval = [];
  const offered = new Map<string, number>();
  for (const hit of hits) {
    const citation = citationLabel(hit);
    const { chunkId, rank, score } = hit;
    const { documentId, sourceId, versionId, articleIds } = hit.citation;
    const passageIds: number[] = [];
    retrieval.push({ chunkId, rank, score, documentId, sourceId, versionId, articleIds, passageIds,
      rejection: citation ? undefined : 'invalid_citation' as const });
    if (!citation) continue;

    // Normalization separates document blocks with blank lines. Keep each whole
    // block and its original UTF-16 offsets, including blocks longer than 420 chars.
    const passagens = [];
    let offset = hit.citation.locator.charStart;
    for (const block of hit.text.split('\n\n')) {
      const trimmedStart = block.trimStart();
      const texto = trimmedStart.trimEnd();
      const start = offset + block.length - trimmedStart.length;
      offset += block.length + 2;
      if (!texto) continue;

      const end = start + texto.length;
      const key = JSON.stringify([documentId, versionId, start, end]);
      const previous = offered.get(key);
      if (previous !== undefined) {
        passageIds.push(previous);
        continue;
      }

      const id = byId.size + 1;
      const rendered = `> “${escapeMarkdown(texto)}”\n\n${citation} · passagem ${start}–${end}`;
      byId.set(id, { chunkId, charStart: start, charEnd: end, rendered,
        key,
        provision: JSON.stringify([documentId, articleIds]),
        articleOpening: /^Art\.\s*\d/.test(texto) });
      offered.set(key, id);
      passageIds.push(id);
      passagens.push({ id, texto });
    }
    if (passagens.length) trechos.push({ fonte: hit.citation.title, passagens });
  }
  return { trechos, byId, retrieval };
}

function isPoint(value: unknown): value is { ponto: string; passagens: unknown[]; lacuna?: boolean } {
  return !!value && typeof value === 'object' &&
    Object.keys(value).every(key => key === 'ponto' || key === 'passagens' || key === 'lacuna') &&
    'ponto' in value && typeof value.ponto === 'string' && value.ponto.trim().length > 0 &&
    'passagens' in value && Array.isArray(value.passagens) &&
    (!('lacuna' in value) || typeof value.lacuna === 'boolean');
}

export function formatEvidence(output: unknown, byId: ReadonlyMap<number, Passage>) {
  const selected = new Map<string, number>();
  const points: { point: number; passageIds: number[]; status: 'supported' | 'unsupported'; gap?: true }[] = [];
  const rejectedReferences: {
    point: number; reference: number; passageId?: number; reason: 'unknown_passage' | 'selection_limit';
  }[] = [];
  const modelPoints = output && typeof output === 'object' && Object.keys(output).length === 1 &&
    'pontos' in output ? output.pontos : undefined;

  if (!Array.isArray(modelPoints) || !modelPoints.every(isPoint)) {
    return { outcome: 'evidence_rejected' as const, points, selectedIds: [], rejectedReferences, text: INSUFFICIENT_CONTEXT };
  }

  const references = modelPoints.map(({ passagens }) => passagens.map(value => {
    const id = typeof value === 'number' && Number.isSafeInteger(value) ? value : undefined;
    const passage = id === undefined ? undefined : byId.get(id);
    return id !== undefined && passage ? { id, ...passage } : undefined;
  }));
  type Candidate = Passage & { id: number };
  const candidates = references.map(refs => {
    const distinct = new Map<string, Candidate>();
    for (const ref of refs) {
      if (ref && !distinct.has(ref.key)) distinct.set(ref.key, ref);
    }
    return [...distinct.values()];
  });
  const select = (candidate: Candidate) => {
    if (selected.size < MAX_EXCERPTS && !selected.has(candidate.key)) {
      selected.set(candidate.key, candidate.id);
    }
  };

  for (const group of candidates) {
    const [first, second] = group;
    if (!first) continue;
    // Two article openings cited together can state separate rules for one point.
    if (group.length === 2 && first.articleOpening && second.articleOpening &&
        first.provision !== second.provision) {
      select(first);
      select(second);
    } else if (!group.some(ref => selected.has(ref.key))) {
      select(first);
    }
  }
  for (const group of candidates) {
    const last = group.at(-1);
    // Preserve the end of a single provision when its proposed list must be cut.
    if (last && group.every(ref => ref.provision === last.provision) &&
        group.filter(ref => !selected.has(ref.key)).length > MAX_EXCERPTS - selected.size) {
      select(last);
    }
    for (const ref of group) select(ref);
  }

  const renderedIds = new Set<number>();
  for (const [index, refs] of references.entries()) {
    const point = index + 1;
    const passageIds = new Set<number>();
    for (const [position, ref] of refs.entries()) {
      const reference = position + 1;
      if (!ref) {
        rejectedReferences.push({ point, reference, reason: 'unknown_passage' });
        continue;
      }
      const id = selected.get(ref.key);
      if (id === undefined) {
        rejectedReferences.push({ point, reference, passageId: ref.id, reason: 'selection_limit' });
      } else {
        passageIds.add(id);
        renderedIds.add(id);
      }
    }
    const hasGap = modelPoints[index].lacuna === true || (modelPoints[index].lacuna === false &&
      refs.some(ref => ref && !selected.has(ref.key)));
    points.push({ point, passageIds: [...passageIds], status: passageIds.size ? 'supported' : 'unsupported',
      ...(hasGap ? { gap: true as const } : {}) });
  }

  const selectedIds = [...renderedIds];
  const partial = points.some(point => point.status === 'unsupported' || point.gap) ||
    rejectedReferences.some(ref => ref.reason === 'unknown_passage');
  const modelAbstained = !selectedIds.length && rejectedReferences.length === 0;
  const outcome = selectedIds.length ? (partial ? 'partial' : 'answered')
    : modelAbstained ? 'model_abstained' : 'evidence_rejected';
  const text = selectedIds.map(id => byId.get(id)!.rendered).join('\n\n');
  return {
    outcome, points, selectedIds, rejectedReferences,
    text: !selectedIds.length ? INSUFFICIENT_CONTEXT : partial ? `${PARTIAL_CONTEXT}\n\n${text}` : text,
  };
}
