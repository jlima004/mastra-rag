import assert from 'node:assert/strict';
import { test } from 'node:test';
import { H11_MVP_POLICY, quoteH11OfflineReservation } from '../embeddings/spend-policy.ts';
import { readRetrievalBody } from './route.ts';
import { parseRetrievalRequest } from './retrieve.ts';

test('retrieval parses a trimmed query, applies defaults and supports Unicode and bounded filters', () => {
  assert.deepEqual(parseRetrievalRequest({ query: '  Quem é o encarregado?  ' }), {
    query: 'Quem é o encarregado?', topK: 5, sourceIds: undefined, documentIds: undefined,
  });
  const bounded = {
    query: '🧪'.repeat(1000), topK: 20,
    sourceIds: ['br-anpd-res-18-2024'], documentIds: ['a'.repeat(64)],
  };
  assert.deepEqual(parseRetrievalRequest(bounded), bounded);
});

test('retrieval rejects out-of-range and caller-controlled scope parameters', () => {
  for (const input of [
    {}, [], null, { query: ' ' }, { query: 'a'.repeat(1001) }, { query: 'a\0b' },
    { query: '\uD800' }, { query: 'ok', topK: 0 }, { query: 'ok', topK: 21 },
    { query: 'ok', topK: 1.5 }, { query: 'ok', topK: '5' }, { query: 'ok', topK: null },
    { query: 'ok', namespace: 'private' }, { query: 'ok', tenant_id: 'public' },
    { query: 'ok', minScore: 0.1 }, { query: 'ok', sourceIds: [] },
    { query: 'ok', sourceIds: ['INVALID'] }, { query: 'ok', documentIds: ['name'] },
    { query: 'ok', documentIds: Array(21).fill('a'.repeat(64)) },
  ]) assert.equal(parseRetrievalRequest(input), undefined);
});

test('body reader enforces the byte limit on a stream before parsing JSON', async () => {
  const request = new Request('http://test.invalid', {
    method: 'POST', body: JSON.stringify({ query: 'teste' }),
  });
  assert.deepEqual(await readRetrievalBody(request), { query: 'teste' });
  await assert.rejects(readRetrievalBody(new Request('http://test.invalid', {
    method: 'POST', body: 'a'.repeat(16_385),
  })));
  await assert.rejects(readRetrievalBody(new Request('http://test.invalid', {
    method: 'POST', body: '{ invalid',
  })));
});

test('query spend shares the daily and monthly ceilings without using the evaluation allotment', () => {
  const snapshot = {
    dailyReservedTokens: 249_999, monthlyReservedTokens: 4_999_999,
    evaluationMonthlyReservedTokens: 100_000,
  };
  const plan = { spaceId: 'chunks_te3s_1536_v1', worstCaseTokenReservation: 1 };
  const quote = quoteH11OfflineReservation(H11_MVP_POLICY, snapshot, plan, 'query');
  assert.equal(quote.projectedDailyReservedTokens, 250_000);
  assert.equal(quote.projectedMonthlyReservedTokens, 5_000_000);
  assert.equal(quote.projectedEvaluationReservedTokens, 100_000);
  assert.throws(() => quoteH11OfflineReservation(H11_MVP_POLICY, snapshot,
    { ...plan, worstCaseTokenReservation: 2 }, 'query'), { code: 'EMBED_BUDGET_EXCEEDED' });
});
