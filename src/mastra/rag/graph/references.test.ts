import assert from 'node:assert/strict';
import { test } from 'node:test';
import { actIdentity, extractReferences } from './references.ts';

test('recognizes targeted legal units with literal provenance and ignores the opening label', () => {
  const text = 'Art. 7º Observar a alínea “b” do inciso IV do § 2º do art. 19 da Lei nº 13.709/2018.';
  const [reference, ...other] = extractReferences(text);
  assert.deepEqual(other, []);
  assert.equal(reference.article, 'art19');
  assert.deepEqual(reference.subunit, ['par2', 'inc4', 'alib']);
  assert.equal(reference.act, 'lei:13709:2018');
  assert.equal(text.slice(reference.start, reference.end), 'alínea “b” do inciso IV do § 2º do art. 19 da Lei nº 13.709/2018');
});

test('keeps annex qualification, unfamiliar acts and compound references distinguishable', () => {
  const refs = extractReferences('Conforme o art. 4º deste Regulamento, o art. 48 da Constituição e os arts. 1º e 2º da LGPD.');
  assert.equal(refs.length, 3);
  assert.equal(refs[0].scope, 'annex');
  assert.equal(refs[1].act, 'external');
  assert.equal(refs[2].unsupported, true);
  assert.equal(refs[2].act, 'lei:13709');
  assert.equal(actIdentity('Resolução CD/ANPD nº 15/2024'), 'resolucaocd/anpd:15:2024');
});

test('supports suffix qualification and references to the current article', () => {
  const refs = extractReferences('Aplica-se o art. 5º, inciso II, da LGPD e o § 1º deste artigo.');
  assert.deepEqual(refs.map(ref => [ref.article, ref.subunit, ref.act]), [
    ['art5', ['inc2'], 'lei:13709'], [null, ['par1'], undefined],
  ]);
});

test('a subunit of another article’s caput stays attached to the explicit article', () => {
  const refs = extractReferences('Nos termos do inciso IV do caput do art. 5º da LGPD.');
  assert.equal(refs.length, 1);
  assert.equal(refs[0].article, 'art5');
  assert.deepEqual(refs[0].subunit, ['inc4']);
  assert.equal(refs[0].act, 'lei:13709');
});
