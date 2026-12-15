import { Agent, type AgentExecutionOptionsBase } from '@mastra/core/agent';
import type { MessageListInput } from '@mastra/core/agent/message-list';
import type { LanguageModel, MastraModelConfig } from '@mastra/core/llm';
import { SpanType } from '@mastra/core/observability';
import { parseRetrievalRequest, retrievePublishedChunks } from '../retrieval/retrieve.ts';
import { loadRetrievalDependencies } from '../retrieval/runtime.ts';
import { formatEvidence, INSUFFICIENT_CONTEXT, prepareEvidence } from './evidence.ts';
import { GENERATION_INSTRUCTIONS, type GenerationAttempt, type GenerationUsage, loadGeneration } from './generation.ts';

export const RAG_AGENT_ID = 'rag';
export const GENERATION_DISABLED = 'A geração de respostas RAG está desabilitada ou sem configuração autorizada.';
const UNAVAILABLE = 'O agente RAG está temporariamente indisponível.';
type RetrievalTopK = 5 | 18;

function readRetrievalTopK(value = '5'): RetrievalTopK {
  if (value === '5') return 5;
  if (value === '18') return 18;
  throw new Error('RAG_RETRIEVAL_TOP_K must be 5 or 18.');
}

type StreamModel = Extract<LanguageModel, { specificationVersion: 'v2' }>;
type ModelCall = Parameters<StreamModel['doStream']>[0];
type StreamPart = NonNullable<Awaited<ReturnType<StreamModel['doStream']>>['stream']> extends
  ReadableStream<infer Part> ? Part : never;

type RetrievalRequest = NonNullable<ReturnType<typeof parseRetrievalRequest>>;
type RetrieveForAgent = (request: RetrievalRequest, signal: AbortSignal) =>
  ReturnType<typeof retrievePublishedChunks>;

type Selection = Omit<ReturnType<typeof formatEvidence>, 'text'>;
type EvidenceDiagnostic = Omit<Selection, 'outcome'> & {
  outcome: Selection['outcome'] | 'no_context' | 'disabled' | 'invalid_question' |
    'retrieval_failed' | 'generation_failed' | 'aborted';
  configuredTopK: RetrievalTopK;
  retrieval: ReturnType<typeof prepareEvidence>['retrieval'];
  passages: {
    id: number; chunkId: string; charStart: number; charEnd: number; selected: boolean;
    rejection?: 'generation_unavailable' | 'invalid_proposal' | 'selection_limit' | 'not_proposed';
  }[];
  generationAttempts?: GenerationAttempt[];
  generationUsage?: GenerationUsage;
  graph?: NonNullable<Awaited<ReturnType<RetrieveForAgent>>['graph']>;
};
type ReportEvidence = (diagnostic: EvidenceDiagnostic) => void;

// Stop waiting without cancelling SQL already in flight or interrupting H11 settlement.
// Promise.race also observes a late rejection from the retrieval.
async function waitForRetrieval(retrieve: RetrieveForAgent, request: RetrievalRequest, signal: AbortSignal) {
  signal.throwIfAborted();
  let onAbort: () => void;
  const aborted = new Promise<never>((_, reject) => {
    onAbort = () => reject(signal.reason);
    signal.addEventListener('abort', onAbort, { once: true });
  });
  try {
    return await Promise.race([retrieve(request, signal), aborted]);
  } finally {
    signal.removeEventListener('abort', onAbort!);
  }
}

function createRagModel(
  retrieve: RetrieveForAgent,
  generation: typeof loadGeneration,
  topK: RetrievalTopK,
  report?: ReportEvidence,
) {
  const answer = async ({ prompt, abortSignal }: ModelCall, diagnostic: EvidenceDiagnostic) => {
    const deadline = AbortSignal.timeout(120_000);
    const signal = abortSignal ? AbortSignal.any([abortSignal, deadline]) : deadline;
    const lastUser = prompt.filter(message => message.role === 'user').at(-1);
    const question = lastUser?.content.length === 1 && lastUser.content[0].type === 'text'
      ? lastUser.content[0].text : undefined;
    const request = parseRetrievalRequest({ query: question, topK });
    try {
      const generate = generation();
      if (!generate) {
        diagnostic.outcome = 'disabled';
        return GENERATION_DISABLED;
      }
      if (!request) {
        diagnostic.outcome = 'invalid_question';
        return 'Envie uma pergunta de texto com até 1.000 caracteres.';
      }

      diagnostic.outcome = 'retrieval_failed';
      const response = await waitForRetrieval(retrieve, request, signal);
      signal.throwIfAborted();
      if (response.graph) diagnostic.graph = response.graph;
      const { trechos, byId, retrieval } = prepareEvidence(response.results.slice(0, topK));
      diagnostic.retrieval = retrieval;
      diagnostic.passages = [...byId].map(([id, { chunkId, charStart, charEnd }]) =>
        ({
          id, chunkId, charStart, charEnd, selected: false,
          ...(response.graph ? { rejection: 'generation_unavailable' as const } : {}),
        }));
      signal.throwIfAborted();
      if (!byId.size) {
        diagnostic.outcome = retrieval.length ? 'evidence_rejected' : 'no_context';
        return INSUFFICIENT_CONTEXT;
      }

      diagnostic.outcome = 'generation_failed';
      const { output, usage } = await generate({ pergunta: request.query, trechos }, signal, attempt => {
        (diagnostic.generationAttempts ??= []).push(attempt);
      });
      diagnostic.generationUsage = usage;
      signal.throwIfAborted();
      const { text, ...selection } = formatEvidence(output, byId);
      Object.assign(diagnostic, selection);
      const selected = new Set(selection.selectedIds);
      const limited = new Set(selection.rejectedReferences.map(ref => ref.passageId));
      for (const passage of diagnostic.passages) {
        passage.selected = selected.has(passage.id);
        if (!response.graph) continue;
        if (passage.selected) delete passage.rejection;
        else if (limited.has(passage.id)) passage.rejection = 'selection_limit';
        else passage.rejection = selection.outcome === 'evidence_rejected' ? 'invalid_proposal' : 'not_proposed';
      }
      return text;
    } catch {
      if (signal.aborted) {
        diagnostic.outcome = 'aborted';
        signal.throwIfAborted();
      }
      return UNAVAILABLE;
    } finally {
      report?.(diagnostic);
    }
  };

  const run = async (options: ModelCall) => {
    const diagnostic: EvidenceDiagnostic = {
      outcome: 'generation_failed', configuredTopK: topK, retrieval: [], passages: [],
      points: [], selectedIds: [], rejectedReferences: [],
    };
    const text = await answer(options, diagnostic);
    const { inputTokens, outputTokens, totalTokens } = diagnostic.generationUsage ?? {};
    return { text, usage: { inputTokens, outputTokens, totalTokens } };
  };
  const doStream: StreamModel['doStream'] = async options => {
    const { text, usage } = await run(options);
    return {
      stream: new ReadableStream<StreamPart>({
        start(controller) {
          controller.enqueue({ type: 'stream-start', warnings: [] });
          controller.enqueue({ type: 'text-start', id: 'answer' });
          controller.enqueue({ type: 'text-delta', id: 'answer', delta: text });
          controller.enqueue({ type: 'text-end', id: 'answer' });
          controller.enqueue({
            type: 'finish', finishReason: 'stop',
            usage,
          });
          controller.close();
        },
      }),
    };
  };
  return {
    specificationVersion: 'v2',
    provider: 'rag',
    modelId: 'evidencias-documentais',
    supportedUrls: {},
    async doGenerate(options: ModelCall) {
      const { text, usage } = await run(options);
      return {
        content: [{ type: 'text' as const, text }],
        finishReason: 'stop' as const,
        warnings: [],
        usage,
      };
    },
    doStream,
  } satisfies MastraModelConfig;
}

class RagAgent extends Agent {
  readonly #prepareStep: NonNullable<AgentExecutionOptionsBase<unknown>['prepareStep']>;

  constructor(
    retrieve: RetrieveForAgent, generation: typeof loadGeneration, topK: RetrievalTopK,
    report?: ReportEvidence,
  ) {
    super({
      id: RAG_AGENT_ID,
      name: 'RAG documental',
      instructions: GENERATION_INSTRUCTIONS,
      model: createRagModel(retrieve, generation, topK, report),
      maxRetries: 0,
      editor: false,
    });
    this.#prepareStep = ({ tracingContext }) => ({
      model: createRagModel(retrieve, generation, topK, diagnostic => {
        const span = tracingContext?.currentSpan;
        const { graph, ...selection } = diagnostic;
        span?.createEventSpan({ name: 'RAG evidence selection', type: SpanType.GENERIC, metadata: selection });
        if (span && graph) {
          span.createEventSpan({
            name: 'RAG graph candidates', type: SpanType.GENERIC,
            metadata: { initial: graph.initial, final: graph.final },
          });
          const events = [
            ['RAG graph seeds', graph.seeds],
            ['RAG graph traversal', graph.traversed],
            ['RAG graph expansion', graph.expanded],
            ['RAG graph passage decisions', diagnostic.passages],
          ] as const;
          for (const [name, items] of events) {
            for (let offset = 0; offset < items.length; offset += 8) {
              span.createEventSpan({ name, type: SpanType.GENERIC, metadata: {
                offset, items: items.slice(offset, offset + 8),
              } });
            }
          }
        }
        report?.(diagnostic);
      }),
    });
  }

  // @mastra/server exposes this capability to Studio. A stateless agent uses
  // the direct /stream transport even when the Studio client enables signals.
  supportsMemory(): false {
    return false;
  }

  #runOptions(options?: Pick<AgentExecutionOptionsBase<unknown>, 'abortSignal'>) {
    // The Studio execution payload can supply models, tools and retry settings.
    // Only caller cancellation crosses the execution boundary.
    return {
      abortSignal: options?.abortSignal,
      tracingOptions: { hideInput: true, hideOutput: true },
      prepareStep: this.#prepareStep,
      maxSteps: 1,
      modelSettings: { maxRetries: 0 },
      maxProcessorRetries: 0,
    };
  }

  override generate: Agent['generate'] = (messages: MessageListInput, options?: AgentExecutionOptionsBase<unknown>) =>
    super.generate(messages, this.#runOptions(options));

  override stream: Agent['stream'] = (messages: MessageListInput, options?: AgentExecutionOptionsBase<unknown>) =>
    super.stream(messages, this.#runOptions(options));
}

export function createRagAgent(
  retrieve?: RetrieveForAgent,
  generation = loadGeneration,
  report?: ReportEvidence,
  environment = process.env,
) {
  const strategy = environment.RAG_RETRIEVAL_STRATEGY ?? 'vector';
  if (strategy !== 'vector' && strategy !== 'graph') {
    throw new Error('RAG_RETRIEVAL_STRATEGY must be vector or graph.');
  }
  const topK = strategy === 'graph' ? 18 : readRetrievalTopK(environment.RAG_RETRIEVAL_TOP_K);
  return new RagAgent(retrieve ?? ((request, signal) => retrievePublishedChunks({
    ...loadRetrievalDependencies(), request, signal, namespace: 'public', strategy,
  })), generation, topK, report);
}
