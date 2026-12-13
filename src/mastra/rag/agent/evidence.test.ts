import assert from 'node:assert/strict';
import { test } from 'node:test';
import { formatEvidence, INSUFFICIENT_CONTEXT, PARTIAL_CONTEXT, prepareEvidence } from './evidence.ts';
import { stepKCases } from './step-k-fixtures.ts';

function points(refs: unknown[][]) {
  return { pontos: refs.map((passagens, index) => ({ ponto: `Ponto ${index + 1}`, passagens })) };
}

for (const row of stepKCases) {
  test(`Step K evidence replay · ${row.id}`, () => {
    const byId = new Map(row.provisions.flatMap((ids, provision) => ids.map(id => [id, {
      chunkId: String(provision),
      charStart: id,
      charEnd: id + 1,
      key: String(id),
      provision: String(provision),
      articleOpening: row.articleOpenings.includes(id),
      rendered: `Passagem #${id}`,
    }])));
    const result = formatEvidence(points(row.refs), byId);

    // Keeping both rules in the first point uses two slots. Point 8 still has no evidence.
    const unsupported = row.id === 'anpd18-07' ? [8] : row.id === 'anpd18-09' ? [1] : [];
    const expected = row.id === 'anpd18-07' ? 'partial' : row.id === 'anpd18-09' ? 'model_abstained' : 'answered';
    assert.equal(result.outcome, expected);
    assert.deepEqual(result.points.filter(point => point.status === 'unsupported').map(point => point.point), unsupported);
    assert.equal(result.selectedIds.length, row.stepK.length);
    assert.ok(result.selectedIds.length <= 8);
    assert.equal(new Set(result.selectedIds).size, result.selectedIds.length);
    assert.ok(row.required.every(id => result.selectedIds.includes(id)), 'keeps passages supporting the gold points');
    assert.equal(result.text.startsWith(PARTIAL_CONTEXT), expected === 'partial');
    if (expected === 'model_abstained') assert.equal(result.text, INSUFFICIENT_CONTEXT);
    if (row.stepKOutcome !== 'partial') assert.deepEqual(result.selectedIds, row.stepK);
    else assert.ok(result.rejectedReferences.length > 0);
    assert.deepEqual(result.rejectedReferences, row.refs.flatMap((refs, point) =>
      refs.flatMap((passageId, reference) => result.selectedIds.includes(passageId) ? [] : [{
        point: point + 1, reference: reference + 1, passageId, reason: 'selection_limit',
      }]),
    ));
  });
}

const text = Array.from({ length: 10 }, (_, index) => `Regra sintética ${index + 1}.`).join('\n\n');
const hit: Parameters<typeof prepareEvidence>[0][number] = {
  chunkId: 'test', rank: 1, score: 1, text,
  citation: {
    documentId: 'doc', sourceId: 'source', versionId: 'v1',
    articleIds: ['test:art1'], title: 'Fonte sintética', url: 'https://example.test/norma',
    legalUnitIds: [], headingPath: [], fetchedAt: '2026-01-01T00:00:00Z',
    locator: { charStart: 100, charEnd: 100 + text.length },
  },
};
const { byId } = prepareEvidence([hit]);
// A stored proposal can use older passage IDs that shared a span.
for (const [id, passage] of [...byId]) byId.set(id + 10, { ...passage, chunkId: 'overlap' });

test('selection_limit alone keeps a point supported despite overflowing and duplicate references', () => {
  const result = formatEvidence(points([[1, 11, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]]), byId);
  assert.equal(result.outcome, 'answered');
  assert.equal(result.selectedIds.length, 8);
  assert.equal(result.selectedIds.filter(id => id === 1 || id === 11).length, 1);
  assert.equal(result.points[0].passageIds.length, 8);
  assert.ok(result.rejectedReferences.every(reference => reference.reason === 'selection_limit'));
  assert.equal(result.rejectedReferences.length, 2);
});

test('reserves room for later points and credits an overlapping passage to each point', () => {
  const result = formatEvidence(points([[1, 2, 3, 4, 5, 6, 7, 8], [9], [19, 10], [11]]), byId);
  assert.equal(result.outcome, 'answered');
  assert.deepEqual(result.points.slice(1).map(point => point.passageIds), [[9], [9], [1]]);
  assert.equal(result.selectedIds.length, 8);
});

test('keeps partiality for an uncovered point and accepts shared evidence after the cap', () => {
  const result = formatEvidence(points([[1], [2], [3], [4], [5], [6], [7], [8], [9], [18], []]), byId);
  assert.equal(result.outcome, 'partial');
  assert.equal(result.selectedIds.length, 8);
  assert.deepEqual(result.points.slice(8), [
    { point: 9, passageIds: [], status: 'unsupported' },
    { point: 10, passageIds: [8], status: 'supported' },
    { point: 11, passageIds: [], status: 'unsupported' },
  ]);
  assert.deepEqual(result.rejectedReferences, [
    { point: 9, reference: 1, passageId: 9, reason: 'selection_limit' },
  ]);
});

test('invalid references still make an otherwise supported selection partial', () => {
  const result = formatEvidence(points([[1, 11, '1', 0, 21, {}]]), byId);
  assert.equal(result.outcome, 'partial');
  assert.deepEqual(result.selectedIds, [1]);
  assert.deepEqual(result.rejectedReferences, [3, 4, 5, 6].map(reference =>
    ({ point: 1, reference, reason: 'unknown_passage' }),
  ));
  assert.equal(result.points[0].status, 'supported');
  assert.ok(result.text.includes(`passagem 100–${100 + 'Regra sintética 1.'.length}`));
  const noEvidence = formatEvidence(points([[21, '1']]), byId);
  assert.equal(noEvidence.outcome, 'evidence_rejected');
  assert.equal(noEvidence.text, INSUFFICIENT_CONTEXT);
});

test('offers each literal span once and exposes its source to the selector', () => {
  const input = prepareEvidence([hit, { ...hit, chunkId: 'overlap', rank: 2 }]);
  assert.equal(input.trechos.length, 1);
  assert.equal(input.trechos[0].fonte, hit.citation.title);
  assert.equal(input.trechos[0].passagens.length, 10);
  assert.equal(input.byId.size, 10);
  assert.deepEqual(input.retrieval[0].passageIds, input.retrieval[1].passageIds);
});

test('signals declared coverage gaps and indispensable excerpts cut by the server limit', () => {
  const result = formatEvidence({ pontos: [
    { ponto: 'Condição sem prova', passagens: [1], lacuna: true },
    { ponto: 'Regra com exceções', passagens: [2, 3, 4, 5, 6, 7, 8, 9], lacuna: false },
  ] }, byId);
  assert.equal(result.outcome, 'partial');
  assert.equal(result.selectedIds.length, 8);
  assert.ok(result.points.every(point => point.gap));
  assert.ok(result.text.startsWith(PARTIAL_CONTEXT));
  assert.equal(formatEvidence({ pontos: [
    { ponto: 'Fora do escopo', passagens: [], lacuna: true },
  ] }, byId).text, INSUFFICIENT_CONTEXT);
});
