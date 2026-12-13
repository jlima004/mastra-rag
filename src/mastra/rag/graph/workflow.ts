import { createStep, createWorkflow } from '@mastra/core/workflows';
import { z } from 'zod';
import type { Pool } from '../ingestion/database.ts';
import { isDocumentOperator } from '../ingestion/workflow.ts';
import { persistKnowledgeGraph, previewKnowledgeGraph } from './build.ts';

export const KNOWLEDGE_GRAPH_BUILD_ID = 'knowledge-graph-build';

const fingerprint = z.string().regex(/^[a-f0-9]{64}$/);
const requestSchema = z.strictObject({
  mode: z.enum(['preview', 'execute']),
  expectedFingerprint: fingerprint.optional().describe('Em execute, informe o fingerprint retornado pela prévia.'),
});
const counts = z.record(z.string(), z.number().int().nonnegative());
const summarySchema = z.object({
  fingerprint,
  publications: z.array(z.object({
    sourceId: z.string(), documentId: z.string(), versionId: z.string(), chunkSetId: z.string(),
  })),
  nodes: counts,
  relations: counts,
  chunkLinks: z.number().int().nonnegative(),
  references: z.object({
    resolved: z.number(), unresolved: z.number(), unresolvedByReason: counts, crossDocument: z.number(),
  }),
  outcome: z.enum(['preview', 'persisted', 'no_op']),
});

export function createKnowledgeGraphBuildWorkflow(getPool: () => Pool) {
  const build = createStep({
    id: 'prepare-or-persist-knowledge-graph',
    inputSchema: requestSchema,
    outputSchema: summarySchema,
    retries: 0,
    execute: async ({ inputData, requestContext, abortSignal }) => {
      if (!isDocumentOperator(requestContext)) throw new Error('KNOWLEDGE_GRAPH_OPERATOR_REQUIRED');
      try {
        const pool = getPool();
        if (inputData.mode === 'execute') {
          if (!inputData.expectedFingerprint) throw new Error('KNOWLEDGE_GRAPH_PREVIEW_REQUIRED');
          return await persistKnowledgeGraph(pool, inputData.expectedFingerprint, abortSignal);
        }
        return { ...await previewKnowledgeGraph(pool), outcome: 'preview' as const };
      } catch (error) {
        if (error instanceof Error && [
          'KNOWLEDGE_GRAPH_INVALID_CATALOG', 'KNOWLEDGE_GRAPH_PREVIEW_REQUIRED', 'KNOWLEDGE_GRAPH_PREVIEW_CHANGED',
        ].includes(error.message)) throw error;
        throw new Error('KNOWLEDGE_GRAPH_BUILD_FAILED');
      }
    },
  });
  return createWorkflow({
    id: KNOWLEDGE_GRAPH_BUILD_ID,
    description: 'Prévia e materialização determinística do grafo normativo das publicações S512.',
    inputSchema: requestSchema,
    outputSchema: summarySchema,
    retryConfig: { attempts: 0 },
    options: {
      shouldPersistSnapshot: () => false,
      autoRestartActiveRuns: false,
      onStart: ({ requestContext }) => {
        if (!isDocumentOperator(requestContext)) throw new Error('KNOWLEDGE_GRAPH_OPERATOR_REQUIRED');
      },
    },
  }).then(build).commit();
}
