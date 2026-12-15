import { RAG_LIMITS } from '../contracts/types.ts';
import { readEmbeddingBudget } from '../embeddings/durable-budget.ts';
import type { EmbeddingProvider } from '../embeddings/provider.ts';
import { RagEmbeddingError } from '../embeddings/errors.ts';
import { E2_MEASURED_TOKENIZER, prepareMeasuredEmbeddingPlan } from '../embeddings/measured-preflight.ts';
import {
  assertDirectOpenAITransport, createEmbeddingProvider, embeddingConfig, hasEmbeddingCredential,
} from '../embeddings/openai.ts';
import {
  estimateH11EmbeddingCostMicroUsd, H11_MVP_POLICY, quoteH11OfflineReservation,
} from '../embeddings/spend-policy.ts';
import { prepareCatalog, readPublication, SPACE, type ValidatedIngestionInput } from './catalog.ts';
import { withTransaction, type Pool, type Transaction } from './database.ts';
import { IngestionError, OpsError } from './errors.ts';
import { ingestValidatedDocument } from './ingest.ts';
import { readProjection } from './projection.ts';
import { LGPD_SOURCE_ID } from '../processing/lgpd.ts';
import {
  MVP_EXPERIMENTAL_CORPUS, MvpAdmissionError, validateMvpSnapshot, type MvpSnapshotPin,
} from '../processing/mvp-corpus.ts';
import {
  RUNTIME_VECTOR_KEY_CONTRACT_SQL, RUNTIME_VECTOR_POLICIES_CONTRACT_SQL,
  RUNTIME_VECTOR_TYPE_CONTRACT_SQL,
} from '../../storage/supabase-runtime-probe.ts';

const APPROVED_PLANS = {
  'br-anpd-res-15-2024': { chunks: 40, measuredTokens: 9863, reservationTokens: 39452, batches: 1 },
  'br-anpd-res-18-2024': { chunks: 25, measuredTokens: 5034, reservationTokens: 20136, batches: 1 },
  [LGPD_SOURCE_ID]: { chunks: 139, measuredTokens: 28976, reservationTokens: 109133, batches: 2 },
} as const;
export type ApprovedSource = keyof typeof APPROVED_PLANS;

export function isApprovedSource(sourceId: string): sourceId is ApprovedSource {
  return Object.hasOwn(APPROVED_PLANS, sourceId);
}

export function approvedProviderCallLimit(sourceId: ApprovedSource): 1 | 2 {
  return APPROVED_PLANS[sourceId].batches;
}

export type H11Provider = Readonly<{
  config?: ReturnType<typeof embeddingConfig>;
  planning: EmbeddingProvider;
  assertTransport: () => void;
  hasCredential: () => boolean;
  forExecution: () => EmbeddingProvider;
}>;

export function configuredH11Provider(): H11Provider {
  const config = embeddingConfig();
  const { provider } = config;
  return {
    config,
    planning: createEmbeddingProvider({ provider }),
    assertTransport: assertDirectOpenAITransport,
    hasCredential: () => hasEmbeddingCredential(provider),
    forExecution: () => createEmbeddingProvider({ provider, allowPaidCalls: true }),
  };
}

export function approvedSnapshot(sourceId: string): MvpSnapshotPin {
  const pin = MVP_EXPERIMENTAL_CORPUS.snapshots.find(pin => pin.sourceId === sourceId);
  if (!isApprovedSource(sourceId) || !pin) throw new OpsError('H11_SOURCE_UNAUTHORIZED');
  return pin;
}

export function prepareApprovedPlan(input: ValidatedIngestionInput, provider: H11Provider) {
  const { sourceId } = input.source;
  if (!isApprovedSource(sourceId)) throw new OpsError('H11_SOURCE_UNAUTHORIZED');
  const catalog = prepareCatalog(input);
  const plan = prepareMeasuredEmbeddingPlan(provider.planning,
    catalog.chunks.map(chunk => ({ chunkId: chunk.chunk_id, text: chunk.content })));
  const approved = APPROVED_PLANS[sourceId];
  if (catalog.chunks.length !== approved.chunks ||
      catalog.set.measured_total_tokens !== approved.measuredTokens ||
      plan.totalTokens !== approved.measuredTokens ||
      plan.worstCaseTokenReservation !== approved.reservationTokens ||
      plan.batches.length !== approved.batches) throw new OpsError('H11_PLAN_MISMATCH');
  return {
    profile: 'S512' as const,
    chunks: approved.chunks,
    measuredTokens: plan.totalTokens,
    reservationTokens: plan.worstCaseTokenReservation,
    batches: plan.batches.length,
    maxProviderCalls: approvedProviderCallLimit(sourceId),
  };
}

export async function readPreflight(tx: Transaction, provider: H11Provider = configuredH11Provider()) {
  provider.assertTransport();
  // Verify the installed package through E2's version check even with no input.
  prepareMeasuredEmbeddingPlan(provider.planning, []);
  const { rows: [space] } = await tx.query<{ status: 'building' | 'active' }>(`
    SELECT status FROM rag.embedding_space
    WHERE space_id=$1 AND provider=$2 AND embedding_model=$3 AND embedding_version=$4
      AND dimension=$5 AND metric=$6 AND vector_type=$7 AND status IN ('building','active')
  `, [SPACE.spaceId, SPACE.provider, SPACE.embeddingModel, SPACE.embeddingVersion,
    SPACE.dimension, SPACE.metric, SPACE.vectorType]);
  if (!space) throw new OpsError('H11_SPACE_CONTRACT_INVALID');

  const { rows: [controls] } = await tx.query<{ compatible: boolean }>(`
    SELECT current_user='rag_app' AND session_user='rag_app'
      AND current_setting('server_version_num')::int / 10000=17
      AND NOT has_column_privilege(current_user,'rag.embedding_space','status','UPDATE')
      AND has_table_privilege(current_user,'rag.chunks_te3s_1536_v1','DELETE')
      AND row_security_active('rag.chunks_te3s_1536_v1')
      AND ${RUNTIME_VECTOR_TYPE_CONTRACT_SQL}
      AND ${RUNTIME_VECTOR_KEY_CONTRACT_SQL}
      AND ${RUNTIME_VECTOR_POLICIES_CONTRACT_SQL}
      AND row_security_active('rag.embedding_attempt')
      AND row_security_active('rag.embedding_reservation')
      AND row_security_active('rag.ingestion_job')
      AND row_security_active('rag.chunk')
      AND has_column_privilege(current_user,'rag.embedding_reservation','batch_plan','INSERT')
      AND has_column_privilege(current_user,'rag.embedding_reservation','exposure_tokens','UPDATE')
      AND has_column_privilege(current_user,'rag.embedding_attempt','input_hash','INSERT')
      AND has_column_privilege(current_user,'rag.embedding_attempt','reported_tokens','UPDATE')
      AND NOT has_column_privilege(current_user,'rag.embedding_attempt','reconciled_tokens','UPDATE')
      AND (SELECT count(*)=4 FROM pg_index
           WHERE indexrelid IN (to_regclass('rag.ingestion_job_one_active'),
             to_regclass('rag.embedding_attempt_active_idx'), to_regclass('rag.embedding_space_one_active'),
             to_regclass('rag.embedding_reservation_period_idx'))
             AND indisvalid AND indisready)
      AND (SELECT count(*)=4 FROM pg_attribute
           WHERE NOT attisdropped AND (
             (attrelid='rag.ingestion_job'::regclass AND attname IN ('observed_at','fence'))
             OR (attrelid='rag.chunk_set'::regclass AND attname='normalized_text' AND NOT attnotnull)
             OR (attrelid='rag.document'::regclass AND attname='purge_pending_at')))
      AND EXISTS (SELECT 1 FROM pg_constraint
          WHERE conrelid='rag.chunk'::regclass AND conname='chunk_byte_count_check'
            AND convalidated AND pg_get_constraintdef(oid) LIKE '%cl100k_base/js-tiktoken@1.0.21%')
    AS compatible`);
  if (!controls?.compatible) throw new OpsError('H11_E2_CONTROLS_INVALID');

  const { rows: [attempts] } = await tx.query<{ ambiguous: boolean; overage: boolean }>(`
    SELECT coalesce(bool_or(state IN ('started','unknown','retryable')),false) AS ambiguous,
           coalesce(bool_or(state='overage'),false) AS overage
    FROM rag.embedding_attempt WHERE reconciled_at IS NULL`);
  const budget = await readEmbeddingBudget(tx);
  const credentialPresent = provider.hasCredential();
  const pending = [
    ...(!credentialPresent ? ['PRODUCTION_KEY_PROVISIONING_PENDING'] : []),
    ...(space.status === 'building' ? ['HOSTED_SPACE_ACTIVATION_PENDING'] : []),
  ];
  return {
    provider: provider.config, tokenizer: E2_MEASURED_TOKENIZER, spaceStatus: space.status,
    catalogCompatible: true, durableControlsPresent: true, credentialPresent, pending,
    budget, attempts,
  };
}

export async function withReadOnlyCatalog<T>(pool: Pool, query: (tx: Transaction) => Promise<T>): Promise<T> {
  return withTransaction(pool, async tx => {
    await tx.query('SET TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY');
    return query(tx);
  });
}

export async function previewSnapshot(
  tx: Transaction,
  input: ValidatedIngestionInput,
  preflight: Awaited<ReturnType<typeof readPreflight>>,
  provider: H11Provider = configuredH11Provider(),
) {
  const { sourceId } = input.source;
  if (!isApprovedSource(sourceId)) throw new OpsError('H11_SOURCE_UNAUTHORIZED');
  const approved = APPROVED_PLANS[sourceId];
  const catalog = prepareCatalog(input);
  const present = await readProjection(tx, catalog);
  const plan = prepareMeasuredEmbeddingPlan(provider.planning,
    catalog.chunks.map(chunk => ({ chunkId: chunk.chunk_id, text: chunk.content })), [...present]);
  const { budget, attempts, pending } = preflight;
  let budgetAvailable = true;
  try {
    quoteH11OfflineReservation(H11_MVP_POLICY, {
      monthlyReservedTokens: Number(budget.monthly_tokens),
      dailyReservedTokens: Number(budget.daily_tokens),
      evaluationMonthlyReservedTokens: Number(budget.evaluation_tokens),
    }, plan, 'ingestion');
  } catch (error) {
    if (!(error instanceof RagEmbeddingError) ||
        !['EMBED_INVALID_INPUT', 'EMBED_BUDGET_EXCEEDED'].includes(error.code)) throw error;
    budgetAvailable = false;
  }
  const publication = await readPublication(tx, catalog.document.document_id);
  const published = publication?.chunkSetId === catalog.set.chunk_set_id;
  const chunks = catalog.chunks.length;
  const measuredTokens = catalog.set.measured_total_tokens;
  const missingChunks = chunks - present.size;
  const matchesFullPlan = !published && missingChunks === approved.chunks &&
    plan.totalTokens === approved.measuredTokens && plan.worstCaseTokenReservation === approved.reservationTokens &&
    plan.batches.length === approved.batches;
  const completeReplay = published && missingChunks === 0;
  const approvedPlan = chunks === approved.chunks && measuredTokens === approved.measuredTokens &&
    (matchesFullPlan || completeReplay);
  const { rows: [state] } = await tx.query<{ deleted: boolean; running: boolean; job_blocked: boolean }>(`
    SELECT EXISTS (SELECT 1 FROM rag.source WHERE source_id=$1 AND deleted_at IS NOT NULL)
        OR EXISTS (SELECT 1 FROM rag.document WHERE document_id=$2 AND deleted_at IS NOT NULL)
        OR EXISTS (SELECT 1 FROM rag.chunk_set WHERE chunk_set_id=$3 AND normalized_text IS NULL) AS deleted,
      EXISTS (SELECT 1 FROM rag.ingestion_job WHERE document_id=$2 AND space_id=$4
        AND kind='ingest' AND status='running' AND lease_expires_at > now()) AS running,
      EXISTS (SELECT 1 FROM rag.ingestion_job WHERE document_id=$2 AND space_id=$4 AND kind='ingest'
        AND rendered_chunk_set_id=$3 AND
        (status IN ('failed','cancelled') OR
         (attempt >= $5 AND status NOT IN ('succeeded','no_op')))) AS job_blocked
  `, [input.source.sourceId, catalog.document.document_id, catalog.set.chunk_set_id, SPACE.spaceId, RAG_LIMITS.MAX_JOB_ATTEMPTS]);
  const blocked = [
    ...(attempts.ambiguous || attempts.overage ? ['EMBED_RECONCILIATION_REQUIRED'] : []),
    ...(!budgetAvailable ? ['EMBED_BUDGET_EXCEEDED'] : []),
    ...(state.deleted ? ['E2_DOCUMENT_DELETED'] : []),
    ...(state.running ? ['H11_JOB_RUNNING'] : []),
    ...(state.job_blocked ? ['E2_JOB_BLOCKED'] : []),
    ...(publication && !published ? ['H11_EXISTING_PUBLICATION'] : []),
    ...(!approvedPlan ? ['H11_PLAN_MISMATCH'] : []),
  ];
  const admission: 'blocked' | 'pending' | 'eligible_for_confirmation' = blocked.length ? 'blocked' : pending.length ? 'pending' : 'eligible_for_confirmation';
  return {
    sourceId,
    documentId: catalog.document.document_id,
    chunkSetId: catalog.set.chunk_set_id,
    profile: 'S512',
    published,
    chunks,
    measuredTokens,
    missingChunks,
    missingTokens: plan.totalTokens,
    initialReservationTokens: plan.worstCaseTokenReservation,
    estimatedInitialMicroUsd: estimateH11EmbeddingCostMicroUsd(plan.totalTokens).toString(),
    estimatedReservationMicroUsd: estimateH11EmbeddingCostMicroUsd(plan.worstCaseTokenReservation).toString(),
    initialBatches: plan.batches.length,
    policyMaxCalls: plan.batches.length ? plan.batches.length + RAG_LIMITS.MAX_JOB_ATTEMPTS - 1 : 0,
    operationalCallLimit: approvedProviderCallLimit(sourceId),
    admission,
    pending, blocked,
  };
}

export async function readDocuments(tx: Transaction, inputs: readonly ValidatedIngestionInput[]) {
  const preflight = await readPreflight(tx);
  const documents = [];
  for (const input of inputs) documents.push(await previewSnapshot(tx, input, preflight));
  return documents;
}

/** Reopen the frozen pair and repeat H11 preflight at the write boundary. */
export async function executeApprovedIngestion(
  pool: Pool, directory: string, sourceId: string, signal?: AbortSignal,
  provider: H11Provider = configuredH11Provider(),
) {
  if (!provider.hasCredential()) throw new RagEmbeddingError('EMBED_CREDENTIAL_UNAVAILABLE');
  if (!isApprovedSource(sourceId)) throw new OpsError('H11_SOURCE_UNAUTHORIZED');
  const input = validateMvpSnapshot(directory, approvedSnapshot(sourceId));
  const preview = await withReadOnlyCatalog(pool, async tx =>
    previewSnapshot(tx, input, await readPreflight(tx, provider), provider));
  if (preview.admission !== 'eligible_for_confirmation') throw new OpsError('H11_EXECUTION_PREFLIGHT_BLOCKED');
  return ingestValidatedDocument(pool, provider.forExecution(), input, {
    maxProviderCalls: approvedProviderCallLimit(sourceId), signal,
  });
}

export function ingestionFailureCode(error: unknown): string {
  if (error instanceof RagEmbeddingError || error instanceof IngestionError || error instanceof MvpAdmissionError) {
    return error.code;
  }
  return error instanceof OpsError ? error.message : 'H11_OPERATION_FAILED';
}
