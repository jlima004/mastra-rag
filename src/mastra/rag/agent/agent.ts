import { Agent, type AgentExecutionOptionsBase } from '@mastra/core/agent';
import type { MessageListInput } from '@mastra/core/agent/message-list';
import type { LanguageModel, MastraModelConfig } from '@mastra/core/llm';
import { parseRetrievalRequest, retrievePublishedChunks } from '../retrieval/retrieve.ts';
import { loadRetrievalDependencies } from '../retrieval/runtime.ts';
import { formatEvidence, INSUFFICIENT_CONTEXT, prepareEvidence } from './evidence.ts';
import { GENERATION_INSTRUCTIONS, loadGeneration } from './generation.ts';

export const RAG_AGENT_ID = 'rag';
export const GENERATION_DISABLED = 'A geração de respostas RAG está desabilitada ou sem configuração autorizada.';
const UNAVAILABLE = 'O agente RAG está temporariamente indisponível.';
const TOP_K = 5;

type StreamModel = Extract<LanguageModel, { specificationVersion: 'v2' }>;
type ModelCall = Parameters<StreamModel['doStream']>[0];
type StreamPart = NonNullable<Awaited<ReturnType<StreamModel['doStream']>>['stream']> extends
  ReadableStream<infer Part> ? Part : never;

type RetrievalRequest = NonNullable<ReturnType<typeof parseRetrievalRequest>>;
type RetrieveForAgent = (request: RetrievalRequest, signal: AbortSignal) =>
  ReturnType<typeof retrievePublishedChunks>;

const runtimeRetrieve: RetrieveForAgent = (request, signal) =>
  retrievePublishedChunks({ ...loadRetrievalDependencies(), request, signal, namespace: 'public' });

type EvidenceDiagnostic = {
  outcome: ReturnType<typeof formatEvidence>['outcome'] | 'no_context';
  hits: number;
  candidates: number;
  rejectedHits: number;
  acceptedSelections: number;
  rejectedSelections: number;
};
type ReportEvidence = (diagnostic: EvidenceDiagnostic) => void;

function createRagModel(
  retrieve: RetrieveForAgent,
  generation: typeof loadGeneration,
  report: ReportEvidence,
) {
  const usage = { inputTokens: undefined, outputTokens: undefined, totalTokens: undefined };
  const answer = async ({ prompt, abortSignal }: ModelCall) => {
    const signal = abortSignal ?? new AbortController().signal;
    const lastUser = prompt.filter(message => message.role === 'user').at(-1);
    const question = lastUser?.content.length === 1 && lastUser.content[0].type === 'text'
      ? lastUser.content[0].text : undefined;
    const request = parseRetrievalRequest({ query: question, topK: TOP_K });
    let text: string;
    try {
      const generate = generation();
      if (!generate) text = GENERATION_DISABLED;
      else if (!request) text = 'Envie uma pergunta de texto com até 1.000 caracteres.';
      else {
        signal.throwIfAborted();
        const response = await retrieve(request, signal);
        const hits = response.results.slice(0, TOP_K);
        signal.throwIfAborted();
        const { trechos, byId, rejectedHits } = prepareEvidence(hits);
        const result = byId.size
          ? formatEvidence(await generate({ pergunta: request.query, trechos }, signal), byId)
          : {
              outcome: rejectedHits > 0 ? 'evidence_rejected' as const : 'no_context' as const,
              acceptedSelections: 0,
              rejectedSelections: 0,
              text: INSUFFICIENT_CONTEXT,
            };
        signal.throwIfAborted();
        const { text: answerText, ...counts } = result;
        report({ ...counts, hits: hits.length, candidates: byId.size, rejectedHits });
        text = answerText;
      }
    } catch {
      signal.throwIfAborted();
      text = UNAVAILABLE;
    }
    return text;
  };
  const doStream: StreamModel['doStream'] = async options => {
    const text = await answer(options);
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
      return {
        content: [{ type: 'text' as const, text: await answer(options) }],
        finishReason: 'stop' as const,
        warnings: [],
        usage,
      };
    },
    doStream,
  } satisfies MastraModelConfig;
}

class RagAgent extends Agent {
  readonly #ragModel: ReturnType<typeof createRagModel>;

  constructor(model: ReturnType<typeof createRagModel>) {
    super({
      id: RAG_AGENT_ID,
      name: 'RAG documental',
      instructions: GENERATION_INSTRUCTIONS,
      model,
      maxRetries: 0,
      editor: false,
    });
    this.#ragModel = model;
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
      model: this.#ragModel,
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
  retrieve: RetrieveForAgent = runtimeRetrieve,
  generation = loadGeneration,
  report?: ReportEvidence,
) {
  const reportEvidence: ReportEvidence = diagnostic => {
    if (report) report(diagnostic);
    else agent.getMastraInstance()?.getLogger().info('RAG evidence selection', diagnostic);
  };
  const agent = new RagAgent(createRagModel(retrieve, generation, reportEvidence));
  return agent;
}
