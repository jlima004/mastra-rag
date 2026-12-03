import { randomUUID } from 'node:crypto';
import { sha256 } from '../contracts/ids.ts';
import {
  assertEmbeddingDispatchPermitted, beginEmbeddingAttempt, closeEmbeddingReservation,
  finishEmbeddingAttempt, inspectEmbeddingFailure, inspectEmbeddingResponse, reserveEmbeddingPlan,
} from '../embeddings/durable-budget.ts';
import { RagEmbeddingError } from '../embeddings/errors.ts';
import { OPENAI_QUERY_MAX_INPUT_TOKENS } from '../embeddings/openai.ts';
import type { EmbeddingProvider } from '../embeddings/provider.ts';
import { assertProviderMatchesSpace, requireEmbeddingSpace } from '../embeddings/space.ts';
import { withTransaction, type Pool } from '../ingestion/database.ts';
import { countH9Cl100kTokens } from '../processing/cl100k-counter.ts';

export const RETRIEVAL_SPACE = requireEmbeddingSpace('chunks_te3s_1536_v1');

export async function embedRetrievalQuery(pool: Pool, provider: EmbeddingProvider, query: string, signal: AbortSignal) {
  assertProviderMatchesSpace(provider, RETRIEVAL_SPACE);
  if (signal.aborted) throw new RagEmbeddingError('EMBED_ABORTED');

  const tokens = countH9Cl100kTokens(query, 'query');
  if (tokens > OPENAI_QUERY_MAX_INPUT_TOKENS) throw new RagEmbeddingError('EMBED_INVALID_INPUT');
  const jobId = randomUUID();
  // Ledger identifiers contain no query text or reusable query fingerprint.
  const batch = {
    chunks: [{ chunkId: sha256('rag:query-input:' + jobId) }],
    hash: sha256('rag:query-batch:' + jobId),
    tokens,
  };
  const attempt = await withTransaction(pool, async tx => {
    // A process loss leaves the job failed and holds the full reservation.
    await tx.query(`INSERT INTO rag.ingestion_job
      (job_id, idempotency_key, kind, space_id, status, stage, error_code, attempt)
      VALUES ($1,$2,'query',$3,'failed','provider','EMBED_RECONCILIATION_REQUIRED',1)`,
    [jobId, sha256('rag:query-job:' + jobId), RETRIEVAL_SPACE.spaceId]);
    await reserveEmbeddingPlan(tx, jobId, {
      spaceId: RETRIEVAL_SPACE.spaceId, totalTokens: tokens, worstCaseTokenReservation: tokens, batches: [batch],
    }, 'query');
    const started = await beginEmbeddingAttempt(tx, jobId, 0, batch, 1);
    if (started.state !== 'started') throw new RagEmbeddingError('EMBED_RESERVATION_MISMATCH');
    return started;
  });

  let outcome: ReturnType<typeof inspectEmbeddingResponse> | ReturnType<typeof inspectEmbeddingFailure>;
  try {
    await withTransaction(pool, tx => assertEmbeddingDispatchPermitted(tx, attempt.attemptId));
    if (new Date().toISOString().slice(0, 10) !== attempt.utcDay) {
      throw new RagEmbeddingError('EMBED_RESERVATION_EXPIRED');
    }
    if (signal.aborted) throw new RagEmbeddingError('EMBED_ABORTED');
    const response = await provider.embed([query], {
      purpose: 'query', signal: AbortSignal.any([signal, AbortSignal.timeout(25_000)]),
    });
    outcome = inspectEmbeddingResponse(response, batch);
    if (outcome.state === 'succeeded' && !outcome.vectors[0].some(value => Math.fround(value) !== 0)) {
      outcome = { state: 'invalid', reportedTokens: outcome.reportedTokens, errorCode: 'EMBED_PROVIDER_FAILURE' };
    }
  } catch (error) {
    outcome = inspectEmbeddingFailure(error, attempt);
  }

  const failureCode = 'errorCode' in outcome ? outcome.errorCode
    : outcome.state === 'overage' ? 'EMBED_RECONCILIATION_REQUIRED' : null;
  await withTransaction(pool, async tx => {
    await finishEmbeddingAttempt(tx, attempt.attemptId, outcome);
    await closeEmbeddingReservation(tx, jobId);
    await tx.query(`UPDATE rag.ingestion_job SET status=$2, stage='settled',
      error_code=$3, updated_at=clock_timestamp() WHERE job_id=$1`,
    [jobId, failureCode ? 'failed' : 'succeeded', failureCode]);
  });

  if (outcome.state !== 'succeeded') {
    throw new RagEmbeddingError(failureCode ?? 'EMBED_PROVIDER_FAILURE');
  }
  return outcome.vectors[0];
}
