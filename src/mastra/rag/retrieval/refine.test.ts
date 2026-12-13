import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { RetrievalResult } from './catalog.ts';
import { questionRelevance, rankComplementary, relevantComplements } from './refine.ts';

function chunk(chunkId: string, score: number, text: string, article: string, start: number, source = 'synthetic') {
  return {
    chunkId, score, text, rank: start + 1,
    citation: {
      sourceId: source, documentId: source, versionId: 'published', title: source,
      locator: { charStart: start, charEnd: start + text.length },
      articleIds: [source + ':art' + article], legalUnitIds: [source + ':art' + article],
      headingPath: [], fetchedAt: '2026-01-01T00:00:00.000Z', url: 'https://example.test',
    },
  } satisfies RetrievalResult;
}

test('promotes complementary provisions without admitting an irrelevant document for diversity', () => {
  const query = questionRelevance('Quais requisitos e prazos regem a transferência internacional?');
  const opening = chunk('opening', 0.82, 'Requisitos da transferência internacional.', '1', 0);
  const overlap = chunk('overlap', 0.81, opening.text, '1', 0);
  const repetitive = chunk('repetitive', 0.80, 'Transferência internacional.', '1', 100);
  const complementary = chunk('complement', 0.73, 'Prazos para a transferência internacional.', '1', 0, 'complementary');
  const unrelated = chunk('irrelevant', 0.55, 'Licença de trânsito.', '1', 0, 'unrelated');
  const global = [opening, overlap, repetitive];
  const eligible = relevantComplements([...global, complementary, unrelated], global, query);
  assert.equal(eligible.includes(unrelated), false);
  const ranked = rankComplementary(eligible, query, 3);
  assert.deepEqual(ranked.map(hit => hit.chunkId), ['opening', 'complement', 'repetitive']);
  assert.deepEqual(ranked.map(hit => hit.rank), [1, 2, 3]);
});

test('keeps quality and provenance when literal content comes from different sources or offsets', () => {
  const query = questionRelevance('Requisitos de comunicação');
  const first = chunk('first', 0.7, 'Requisitos de comunicação.', '1', 0);
  const distinctSource = chunk('second', 0.69, first.text, '1', 0, 'second');
  const distinctOffset = chunk('third', 0.68, first.text, '1', 50);
  assert.equal(rankComplementary([first, distinctSource, distinctOffset], query, 3).length, 3);
});

test('matches exact subprovisions and named acts without consulting an answer', () => {
  const query = questionRelevance('Quando se aplica o inciso II do art. 7º da LGPD?');
  assert.equal(query.mentions('Lei nº 13.709/2018'), true);
  assert.equal(query.namesProvision('lgpd:art7:inc2', 'Lei nº 13.709/2018'), true);
  assert.equal(query.namesProvision('lgpd:art7:inc3', 'Lei nº 13.709/2018'), false);
  assert.equal(query.namesProvision('outro:art7:inc2', 'Resolução ANPD nº 7/2024'), false);
});
