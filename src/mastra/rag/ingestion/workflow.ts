import type { RequestContext } from '@mastra/core/request-context';
import { createStep, createWorkflow } from '@mastra/core/workflows';
import { z } from 'zod';
import { RAG_OPERATOR_ID } from '../../security/server-auth.ts';
import { validateMvpSnapshot } from '../processing/mvp-corpus.ts';
import type { ValidatedIngestionInput } from './catalog.ts';
import type { Pool } from './database.ts';
import { snapshotDirectory } from './documents.ts';
import { OpsError } from './errors.ts';
import {
  approvedSnapshot, executeApprovedIngestion, ingestionFailureCode, configuredH11Provider, prepareApprovedPlan,
  previewSnapshot, readPreflight, withReadOnlyCatalog, type H11Provider,
} from './h11.ts';

export const DOCUMENT_INGESTION_ID = 'document-ingestion';
const EXECUTION_CONFIRMATION = 'confirm-document-ingestion';

const requestSchema = z.strictObject({
  sourceId: z.string().min(1).max(80),
  mode: z.enum(['preview', 'execute']),
  confirmation: z.string().max(64).optional().describe('Digite confirm-document-ingestion para autorizar execute.'),
});
const sourceSchema = z.object({
  sourceId: z.string(), title: z.string(), officialSource: z.string(), snapshotSource: z.string().optional(),
});
const snapshotSchema = sourceSchema.extend({ documentId: z.string(), frozenVersionId: z.string() });
const planSchema = z.object({
  profile: z.literal('S512'),
  chunks: z.number(), measuredTokens: z.number(), reservationTokens: z.number(),
  batches: z.number(), maxProviderCalls: z.literal([1, 2]),
});
const publicationSchema = z.object({
  published: z.boolean(),
  missingChunks: z.number(),
  admission: z.enum(['blocked', 'pending', 'eligible_for_confirmation']),
  pending: z.array(z.string()),
  blocked: z.array(z.string()),
});
const executionSchema = z.object({
  outcome: z.enum(['preview', 'no_op', 'published', 'stale']),
  chunkSetId: z.string().optional(),
  jobId: z.string().optional(),
});
const resultSchema = snapshotSchema.extend({
  plan: planSchema,
  publicationBeforeExecution: publicationSchema,
}).extend(executionSchema.shape);

export type DocumentIngestionDependencies = Readonly<{
  getPool: () => Pool;
  getDirectory: () => string | undefined;
  executionEnabled: () => boolean;
  provider?: H11Provider;
}>;

export function isDocumentOperator(context: RequestContext): boolean {
  const user = context.get('user') as { id?: string; role?: string } | undefined;
  return user?.id === RAG_OPERATOR_ID && user.role === 'admin';
}

export function createDocumentIngestionWorkflow(deps: DocumentIngestionDependencies) {
  const provider = deps.provider ?? configuredH11Provider();
  type Run = { id: string; request: z.infer<typeof requestSchema>; input?: ValidatedIngestionInput };
  // OnStart runs only for a fresh run. The raw document remains in memory
  // and this per-request authorization cannot be restored from a run snapshot.
  const activeRuns = new WeakMap<RequestContext, Run>();
  function active(context: RequestContext, runId: string) {
    const run = activeRuns.get(context);
    if (!run || run.id !== runId) throw new OpsError('INGESTION_FRESH_RUN_REQUIRED');
    return run;
  }
  function validatedInput(run: Run) {
    if (!run.input) throw new OpsError('INGESTION_SNAPSHOT_VALIDATION_REQUIRED');
    return run.input;
  }

  const source = createStep({
    id: 'validate-source', inputSchema: requestSchema, outputSchema: sourceSchema,
    execute: async ({ requestContext, runId }) => {
      const pin = approvedSnapshot(active(requestContext, runId).request.sourceId);
      return { sourceId: pin.sourceId, title: pin.title, officialSource: pin.canonicalUri, snapshotSource: pin.acquiredUri };
    },
  });
  const snapshot = createStep({
    id: 'validate-snapshot', inputSchema: sourceSchema, outputSchema: snapshotSchema,
    execute: async ({ inputData, requestContext, runId }) => {
      const run = active(requestContext, runId);
      try {
        const pin = approvedSnapshot(run.request.sourceId);
        run.input = validateMvpSnapshot(snapshotDirectory(deps.getDirectory(), pin), pin);
        return { ...inputData, documentId: pin.documentId, frozenVersionId: pin.documentVersionId };
      } catch (error) {
        throw new OpsError(ingestionFailureCode(error));
      }
    },
  });
  const plan = createStep({
    id: 'prepare-plan', inputSchema: snapshotSchema, outputSchema: planSchema,
    execute: async ({ requestContext, runId }) => {
      try {
        return prepareApprovedPlan(validatedInput(active(requestContext, runId)), provider);
      } catch (error) {
        throw new OpsError(ingestionFailureCode(error));
      }
    },
  });
  const publication = createStep({
    id: 'check-publication', inputSchema: planSchema, outputSchema: publicationSchema,
    execute: async ({ requestContext, runId }) => {
      try {
        const input = validatedInput(active(requestContext, runId));
        const { published, missingChunks, admission, pending, blocked } = await withReadOnlyCatalog(deps.getPool(), async tx =>
          previewSnapshot(tx, input, await readPreflight(tx, provider), provider));
        return { published, missingChunks, admission, pending, blocked };
      } catch (error) {
        throw new OpsError(ingestionFailureCode(error));
      }
    },
  });
  const execute = createStep({
    id: 'execute-ingestion', inputSchema: publicationSchema, outputSchema: executionSchema, retries: 0,
    execute: async ({ requestContext, runId, abortSignal }) => {
      const run = active(requestContext, runId);
      activeRuns.delete(requestContext);
      if (run.request.mode === 'preview') return { outcome: 'preview' as const };
      try {
        validatedInput(run);
        if (!deps.executionEnabled() || run.request.confirmation !== EXECUTION_CONFIRMATION) {
          throw new OpsError('EMBED_PAID_NOT_AUTHORIZED');
        }
        const { sourceId } = run.request;
        const directory = snapshotDirectory(deps.getDirectory(), approvedSnapshot(sourceId));
        const result = await executeApprovedIngestion(deps.getPool(), directory, sourceId, abortSignal, provider);
        return {
          outcome: result.outcome, chunkSetId: result.chunkSetId,
          jobId: 'jobId' in result ? result.jobId : undefined,
        };
      } catch (error) {
        throw new OpsError(ingestionFailureCode(error));
      }
    },
  });
  const result = createStep({
    id: 'present-result', inputSchema: executionSchema, outputSchema: resultSchema,
    execute: async ({ inputData, getStepResult }) => ({
      ...getStepResult(snapshot),
      plan: getStepResult(plan),
      publicationBeforeExecution: getStepResult(publication),
      ...inputData,
    }),
  });

  return createWorkflow({
    id: DOCUMENT_INGESTION_ID,
    description: 'Prévia e ingestão dos snapshots congelados da LGPD e das Resoluções ANPD 15 e 18.',
    inputSchema: requestSchema,
    outputSchema: resultSchema,
    retryConfig: { attempts: 0 },
    options: {
      shouldPersistSnapshot: () => false,
      autoRestartActiveRuns: false,
      onStart: ({ requestContext, runId, getInitData }) => {
        if (!isDocumentOperator(requestContext)) throw new OpsError('INGESTION_OPERATOR_REQUIRED');
        const request = requestSchema.parse(getInitData());
        if (request.mode === 'execute' &&
            (!deps.executionEnabled() || request.confirmation !== EXECUTION_CONFIRMATION)) {
          throw new OpsError('EMBED_PAID_NOT_AUTHORIZED');
        }
        activeRuns.set(requestContext, { id: runId, request });
      },
      onFinish: ({ requestContext, runId }) => {
        if (activeRuns.get(requestContext)?.id === runId) activeRuns.delete(requestContext);
      },
    },
  }).then(source).then(snapshot).then(plan).then(publication).then(execute).then(result).commit();
}
