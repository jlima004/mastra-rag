import { romanToDecimal } from '../processing/legal.ts';

const NUMBER = String.raw`\d{1,6}(?:\.\d{3})?`;
const ACT = String.raw`(Lei(?:\s+(?:Complementar|Geral de Proteção de Dados(?: Pessoais)?))?|Decreto(?:-Lei)?|Resoluç(?:ão|ões)(?:\s+(?:CD\s*\/\s*)?ANPD)?)\s*(?:n[.º°o]*\s*)?(${NUMBER})(?:\s*\/\s*(\d{4})|,\s*de\s+\d{1,2}\s+de\s+\p{L}+\s+de\s+(\d{4}))?`;
const PART = String.raw`\d{1,4}(?:\s*[-–]\s*[a-z])?`;
const PARAGRAPH = String.raw`(?:§\s*${PART}\s*[º°o]?|parágrafo\s+único)`;
const INCISO = String.raw`inciso\s+[ivxlcdm]+(?:-[a-z])?\b`;
const ALINEA = String.raw`alínea\s+["“‘']?[a-z]["”’']?`;
const CONNECTOR = String.raw`\s+(?:d[oa]s?)\s+`;
const ARTICLE = String.raw`(?:\bart(?:igo)?\.\s*|\bartigo\s+)(${PART})[º°o]?`;
const DIRECT = new RegExp(
  String.raw`(?:(${ALINEA})${CONNECTOR})?(?:(${INCISO})${CONNECTOR})?(?:(${PARAGRAPH})${CONNECTOR})?(?:caput${CONNECTOR})?${ARTICLE}(?![\p{L}\d])`, 'giu',
);
const AFTER_ARTICLE = new RegExp(
  String.raw`^(?:\s*,\s*(${PARAGRAPH}))?(?:\s*,\s*(${INCISO}))?(?:\s*,\s*(${ALINEA}))?`, 'iu',
);
const PLURAL_ARTICLES = new RegExp(
  String.raw`\b(?:arts\.|artigos)\s+${PART}[º°o]?(?:\s*(?:,|e|a)\s*${PART}[º°o]?)+`, 'giu',
);
const SAME_ARTICLE = new RegExp(
  String.raw`(${ALINEA}|${INCISO}|${PARAGRAPH})\s+(?:deste artigo|do caput)(?![\p{L}])`, 'giu',
);
const LOCAL_SCOPE = /^(?:\s*,?\s+)(?:deste\s+(Regulamento|Anexo)|desta\s+(Resolução|Lei))/iu;
const NAMED = new RegExp(String.raw`^(?:\s*,?\s+)(?:d[oa]s?\s+)(${ACT}|LGPD\b|Lei Geral de Proteção de Dados(?: Pessoais)?)`, 'iu');
const OTHER_ACT = /^(?:\s*,?\s+)(?:d[oa]s?\s+)(?:Lei|Decreto|Resoluç(?:ão|ões)|Constituição|Portaria|Instrução Normativa|C[oó]digo|Regulamento|Estatuto|Marco Civil|Medida Provisória|Regimento)\b/iu;
const LIST_TAIL = /^\s*(?:,\s*(?=\d)|(?:[ea]|aos?)\s+(?:art(?:igo)?\.\s*)?(?=\d))/iu;

export function fold(value: string) {
  return value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

export function actIdentity(value: string): string | null {
  if (/^(?:LGPD|Lei Geral de Proteção de Dados(?: Pessoais)?)$/iu.test(value)) return 'lei:13709';
  const match = new RegExp(ACT, 'iu').exec(value);
  if (!match) return null;
  const kind = fold(match[1]).replace(/\s/g, '');
  const number = match[2].replace('.', '');
  const year = match[3] ?? match[4];
  return [kind.startsWith('lei') && kind !== 'leicomplementar' ? 'lei' : kind, number, year]
    .filter(Boolean).join(':');
}

export type LegalReference = {
  start: number;
  end: number;
  article: string | null;
  subunit: string[];
  scope?: 'main' | 'annex';
  act?: string;
  unsupported?: true;
};

function locatorPart(value: string) {
  return fold(value).replace(/\s/g, '').replace('–', '-').replace(/^0+(?=\d)/, '');
}

function subunitParts(paragraph?: string, inciso?: string, alinea?: string) {
  const par = paragraph?.match(/§\s*(\d+)(?:\s*[-–]\s*([a-z]))?/iu);
  const inc = inciso?.match(/inciso\s+([ivxlcdm]+)(?:-([a-z]))?/iu);
  const roman = inc && romanToDecimal(inc[1]);
  const letter = alinea?.match(/alínea\s+["“‘']?([a-z])/iu)?.[1];
  return [
    ...(par ? ['par' + locatorPart(par[1]) + (par[2] ? '-' + fold(par[2]) : '')] : paragraph ? ['parunico'] : []),
    ...(inciso ? ['inc' + (roman ?? 'invalid') + (inc?.[2] ? '-' + fold(inc[2]) : '')] : []),
    ...(letter ? ['ali' + fold(letter)] : []),
  ];
}

/** Each returned span is a literal mention in the normalized legal block. */
export function extractReferences(text: string): LegalReference[] {
  const refs: LegalReference[] = [];
  for (const match of text.matchAll(DIRECT)) {
    // Initial Art. is the block label. Internal article references are separate mentions.
    if (match.index === 0 && /^Art\.\s/iu.test(text)) continue;
    const [literal, alinea, inciso, paragraph, article] = match;
    const after = AFTER_ARTICLE.exec(text.slice(match.index + literal.length))!;
    const tail = text.slice(match.index + literal.length + after[0].length);
    const named = NAMED.exec(tail);
    const local = LOCAL_SCOPE.exec(tail);
    const external = !named && !local ? OTHER_ACT.exec(tail) : null;
    const list = LIST_TAIL.test(tail) ||
      /\b(?:incisos|alíneas|parágrafos)\s+[ivxlcdm\d, a-e]+\s+d[oa]s?\s*$/iu.test(text.slice(0, match.index));
    const qualified = named?.[0] ?? local?.[0] ?? external?.[0] ?? '';
    refs.push({
      start: match.index, end: match.index + literal.length + after[0].length + qualified.length,
      article: 'art' + locatorPart(article),
      subunit: subunitParts(paragraph ?? after[1], inciso ?? after[2], alinea ?? after[3]),
      ...(local ? { scope: local[1] ? 'annex' : 'main' } : {}),
      ...(named || external ? { act: (named && actIdentity(named[1])) || 'external' } : {}),
      ...(list ? { unsupported: true } : {}),
    });
  }
  for (const match of text.matchAll(SAME_ARTICLE)) {
    if (refs.some(ref => ref.start <= match.index && ref.end > match.index)) continue;
    const unit = match[1];
    refs.push({
      start: match.index, end: match.index + match[0].length, article: null,
      subunit: subunitParts(/^(?:§|par)/iu.test(unit) ? unit : undefined,
        /^inc/iu.test(unit) ? unit : undefined, /^alí/iu.test(unit) ? unit : undefined),
    });
  }
  for (const match of text.matchAll(PLURAL_ARTICLES)) {
    const named = NAMED.exec(text.slice(match.index + match[0].length));
    refs.push({
      start: match.index, end: match.index + match[0].length + (named?.[0].length ?? 0),
      article: 'articles', subunit: [], unsupported: true,
      ...(named ? { act: actIdentity(named[1]) ?? 'external' } : {}),
    });
  }
  const actMention = new RegExp(String.raw`${ACT}|\bLGPD\b|\bLei Geral de Proteção de Dados(?: Pessoais)?`, 'giu');
  for (const match of text.matchAll(actMention)) {
    if (refs.some(ref => ref.start <= match.index && ref.end > match.index)) continue;
    refs.push({
      start: match.index, end: match.index + match[0].length,
      article: null, subunit: [], act: actIdentity(match[0]) ?? 'external',
    });
  }
  return refs.sort((a, b) => a.start - b.start || a.end - b.end);
}
