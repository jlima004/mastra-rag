import type { retrievePublishedChunks } from '../retrieval/retrieve.ts';
import { type EvidenceInput, MAX_EXCERPTS } from './generation.ts';

export const INSUFFICIENT_CONTEXT = 'O contexto recuperado é insuficiente para responder à pergunta.';
export const PARTIAL_CONTEXT = 'Resposta parcial. As passagens citadas sustentam apenas parte da pergunta. O contexto disponível não fundamenta os demais pontos.';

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

export function prepareEvidence(hits: RetrievalResult[]) {
  const trechos: EvidenceInput['trechos'] = [];
  const byId = new Map<number, string>();
  let rejectedHits = 0;
  for (const hit of hits) {
    const citation = citationLabel(hit);
    if (!citation) {
      rejectedHits++;
      continue;
    }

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

      const id = byId.size + 1;
      byId.set(id, `> “${escapeMarkdown(texto)}”\n\n${citation} · passagem ${start}–${start + texto.length}`);
      passagens.push({ id, texto });
    }
    if (passagens.length) trechos.push({ passagens });
  }
  return { trechos, byId, rejectedHits };
}

export function formatEvidence(output: unknown, byId: ReadonlyMap<number, string>) {
  const abstain = (outcome: 'model_abstained' | 'evidence_rejected', rejectedSelections: number) =>
    ({ outcome, rejectedSelections, acceptedSelections: 0, text: INSUFFICIENT_CONTEXT });

  if (!output || typeof output !== 'object' || Object.keys(output).length !== 2 ||
      !('cobertura' in output) || !('passagens' in output) || !Array.isArray(output.passagens)) {
    return abstain('evidence_rejected', 0);
  }
  const { cobertura, passagens } = output;
  if (cobertura === 'nenhuma' && passagens.length === 0) return abstain('model_abstained', 0);
  if (cobertura !== 'completa' && cobertura !== 'parcial') return abstain('evidence_rejected', passagens.length);

  const selected = new Set<string>();
  let rejectedSelections = 0;
  for (const id of passagens) {
    const original = Number.isSafeInteger(id) ? byId.get(id) : undefined;
    if (original && selected.has(original)) continue;
    if (!original || selected.size >= MAX_EXCERPTS) rejectedSelections++;
    else selected.add(original);
  }
  if (!selected.size) return abstain('evidence_rejected', rejectedSelections);

  const partial = cobertura === 'parcial' || rejectedSelections > 0;
  const text = [...selected].join('\n\n');
  return {
    outcome: partial ? 'partial' as const : 'answered' as const,
    rejectedSelections,
    acceptedSelections: selected.size,
    text: partial ? `${PARTIAL_CONTEXT}\n\n${text}` : text,
  };
}
