import { actIdentity, extractReferences, fold } from '../graph/references.ts';
import type { RetrievalResult } from './catalog.ts';

const STOP_WORDS = new Set(('ainda algum alguma artigo artigos cada como coisa quais qual quando quanto quantos ' +
  'quem qualquer aquilo aquele aquela desta deste dessa desse entre esse essa esta este isso isto ' +
  'meus minha nosso nossa onde para pela pelo pelas pelos porque podem podemos pode poderia ' +
  'realizar segundo sempre sendo serao sobre tambem tenho temos tratam uma umas voce voces ' +
  'devem dever seja sejam deve foram forma casos caso lei lgpd resolucao anpd caput').split(' '));

function words(text: string) {
  const tokens = fold(text).match(/[a-z]{3,}/g) ?? [];
  return new Set(tokens.filter(word => !STOP_WORDS.has(word)).map(word =>
    word.length > 4 ? word.replace(/(?:oes|ao)$/, 'ao').replace(/s$/, '') : word));
}

function sameAct(left: string, right: string) {
  return left.replace(/^resolucao[^:]*:/, 'resolucao:') === right.replace(/^resolucao[^:]*:/, 'resolucao:');
}

export function questionRelevance(query: string) {
  const refs = extractReferences(' ' + query);
  const terms = words(query);
  const acts = refs.flatMap(ref => ref.act ? [ref.act] : []);
  function matchesAct(title: string, target: string) {
    const act = actIdentity(title);
    return !!act && (sameAct(act, target) || sameAct(act.replace(/:\d{4}$/, ''), target));
  }
  return {
    namesAct: acts.length > 0,
    mentions(title: string) {
      return acts.some(act => matchesAct(title, act));
    },
    namesProvision(locator: string, title: string) {
      const [, article, rest] = /(?:^|:)(art\d+(?:-[a-z])?)(?::(.*))?$/.exec(locator) ?? [];
      return refs.some(ref => !ref.unsupported && ref.article && ref.article === article &&
        ref.subunit.join(':') === (rest ?? '') && (!ref.act || matchesAct(title, ref.act)));
    },
    overlap(text: string) {
      if (!terms.size) return 0;
      const available = words(text);
      return [...terms].filter(term => available.has(term)).length / terms.size;
    },
  };
}

export type QuestionRelevance = ReturnType<typeof questionRelevance>;

export function rankComplementary(
  hits: RetrievalResult[], relevance: QuestionRelevance, topK: number, graphBonus = new Map<string, number>(),
  vectorIds?: Set<string>, maxGraphChunks = 6,
) {
  const articles = new Map<string, number>();
  for (const hit of hits) {
    for (const id of hit.citation.articleIds) {
      const article = hit.citation.documentId + ':' + id;
      articles.set(article, (articles.get(article) ?? 0) + 1);
    }
  }
  const pending = hits.map(hit => {
    const { articleIds, documentId, title, legalUnitIds } = hit.citation;
    const overlap = relevance.overlap(hit.text);
    const explicitlyRequested = legalUnitIds.some(id => relevance.namesProvision(id, title));
    const scopedArticles = articleIds.map(id => documentId + ':' + id);
    const uniqueVectorEvidence = vectorIds?.has(hit.chunkId) &&
      scopedArticles.some(id => articles.get(id) === 1);
    return {
      hit, overlap, articleIds: scopedArticles,
      score: hit.score + 0.10 * overlap + (explicitlyRequested ? 0.05 : 0) +
        (relevance.mentions(title) ? 0.035 : 0) + (graphBonus.get(hit.chunkId) ?? 0) +
        (uniqueVectorEvidence ? 0.06 : 0),
    };
  });
  const seenDocuments = new Set<string>();
  const seenArticles = new Map<string, number>();
  const seenSpans = new Set<string>();
  const selected: RetrievalResult[] = [];
  let graphCount = 0;
  // Anchor graph augmentation in the head of the already diversified ranking.
  const protectedHead = vectorIds ? Math.min(4, topK) : 0;
  while (pending.length && selected.length < topK) {
    const adjusted = (item: typeof pending[number]) => {
      const previous = item.articleIds.length
        ? Math.min(...item.articleIds.map(article => seenArticles.get(article) ?? 0)) : 0;
      const novelty = !seenDocuments.has(item.hit.citation.documentId) && item.overlap >= 0.15 ? 0.04 : 0;
      return item.score + novelty - Math.min(previous, 3) * 0.045;
    };
    const protectedIndex = selected.length < protectedHead
      ? pending.findIndex(item => vectorIds?.has(item.hit.chunkId)) : -1;
    if (protectedIndex < 0) {
      pending.sort((a, b) => adjusted(b) - adjusted(a) || a.hit.rank - b.hit.rank ||
        a.hit.chunkId.localeCompare(b.hit.chunkId));
    }
    const [{ hit, articleIds }] = pending.splice(Math.max(0, protectedIndex), 1);
    const graphOnly = vectorIds && !vectorIds.has(hit.chunkId);
    if (graphOnly && graphCount >= maxGraphChunks) continue;
    const { documentId, versionId, locator: { charStart, charEnd } } = hit.citation;
    const span = JSON.stringify([documentId, versionId, charStart, charEnd]);
    if (seenSpans.has(span)) continue;
    if (graphOnly) graphCount++;
    seenSpans.add(span);
    seenDocuments.add(documentId);
    for (const article of articleIds) seenArticles.set(article, (seenArticles.get(article) ?? 0) + 1);
    selected.push({ ...hit, rank: selected.length + 1 });
  }
  return selected;
}

export function relevantComplements(
  hits: RetrievalResult[], global: RetrievalResult[], relevance: QuestionRelevance,
) {
  if (!global.length) return hits;
  // Titles and preambles can be cosine outliers. Use the head of the
  // distribution to qualify a complementary document against the global result.
  const head = global[Math.min(2, global.length - 1)].score;
  const floor = global.at(-1)!.score;
  const globalIds = new Set(global.map(hit => hit.chunkId));
  return hits.filter(hit => {
    if (globalIds.has(hit.chunkId)) return true;
    const { title, legalUnitIds } = hit.citation;
    const direct = legalUnitIds.some(id => relevance.namesProvision(id, title));
    const overlap = relevance.overlap(hit.text);
    const focused = direct || overlap >= 0.25;
    return hit.score >= head - (focused ? 0.28 : 0.16) &&
      (hit.score >= floor || (focused && hit.score >= floor - 0.12));
  });
}
