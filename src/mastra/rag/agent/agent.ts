import { Agent, type AgentExecutionOptionsBase } from '@mastra/core/agent';
import type { MessageListInput } from '@mastra/core/agent/message-list';
import type { LanguageModel, MastraModelConfig } from '@mastra/core/llm';
import { parseRetrievalRequest, retrievePublishedChunks } from '../retrieval/retrieve.ts';
import { loadRetrievalDependencies } from '../retrieval/runtime.ts';
import {
  GENERATION_INSTRUCTIONS, loadGeneration, MAX_EXCERPT_LENGTH, MAX_EXCERPTS,
} from './generation.ts';

export const RAG_AGENT_ID = 'rag';
export const INSUFFICIENT_CONTEXT = 'O contexto recuperado é insuficiente para responder à pergunta.';
export const GENERATION_DISABLED = 'A geração de respostas RAG está desabilitada ou sem configuração autorizada.';
const UNAVAILABLE = 'O agente RAG está temporariamente indisponível.';
const TOP_K = 5;

type RetrievalResult = Awaited<ReturnType<typeof retrievePublishedChunks>>['results'][number];
type StreamModel = Extract<LanguageModel, { specificationVersion: 'v2' }>;
type ModelCall = Parameters<StreamModel['doStream']>[0];
type StreamPart = NonNullable<Awaited<ReturnType<StreamModel['doStream']>>['stream']> extends
  ReadableStream<infer Part> ? Part : never;

type RetrievalRequest = NonNullable<ReturnType<typeof parseRetrievalRequest>>;
type RetrieveForAgent = (request: RetrievalRequest, signal: AbortSignal) =>
  ReturnType<typeof retrievePublishedChunks>;

const runtimeRetrieve: RetrieveForAgent = (request, signal) =>
  retrievePublishedChunks({ ...loadRetrievalDependencies(), request, signal, namespace: 'public' });

function escapeMarkdown(text: string): string {
  return text.replace(/[\r\n\t]+/g, ' ').replace(/[\\`*_{}\[\]()<>#+.!|~:\-]/g, '\\$&');
}

function formatEvidence(output: unknown, hits: RetrievalResult[]): string {
  if (!output || typeof output !== 'object' || Object.keys(output).length !== 1 ||
      !('evidencias' in output) || !Array.isArray(output.evidencias) ||
      output.evidencias.length < 1 || output.evidencias.length > MAX_EXCERPTS) return INSUFFICIENT_CONTEXT;

  const passages = new Set<string>();
  for (const entry of output.evidencias) {
    if (!entry || typeof entry !== 'object' || Object.keys(entry).length !== 2 ||
        !Number.isInteger(entry.trecho) || typeof entry.citacao !== 'string') return INSUFFICIENT_CONTEXT;
    const hit = hits[entry.trecho - 1];
    const quote = entry.citacao.trim();
    if (!hit || !quote || quote.length > MAX_EXCERPT_LENGTH || !hit.text.includes(quote)) {
      return INSUFFICIENT_CONTEXT;
    }
    const { title, articleIds, locator } = hit.citation;
    const url = URL.canParse(hit.citation.url) ? new URL(hit.citation.url) : undefined;
    if (url?.protocol !== 'https:' || url.username || url.password) return INSUFFICIENT_CONTEXT;
    const articles = articleIds.map(id => {
      const number = /:art(\d+(?:-[a-z])?)$/.exec(id)?.[1];
      return number ? `${id.includes(':anexo1:') ? 'Anexo, ' : ''}art. ${number}` : '';
    });
    if (!articles.length || articles.some(article => !article)) return INSUFFICIENT_CONTEXT;
    const articleLabel = articles.length === 1 ? articles[0] : `artigos no trecho (${articles.join('; ')})`;
    passages.add(
      `> “${escapeMarkdown(quote)}”\n\n` +
      `**${escapeMarkdown(title)}** · ${escapeMarkdown(articleLabel)} · [Fonte oficial](<${url.href}>) ` +
      `· trecho ${locator.charStart}–${locator.charEnd}`,
    );
  }
  return [...passages].join('\n\n');
}

function createRagModel(
  retrieve: RetrieveForAgent,
  generation: typeof loadGeneration,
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
        text = hits.length
          ? formatEvidence(await generate({
              pergunta: request.query,
              trechos: hits.map((hit, i) => ({ trecho: i + 1, texto: hit.text })),
            }, signal), hits)
          : INSUFFICIENT_CONTEXT;
        signal.throwIfAborted();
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

export function createRagAgent(retrieve: RetrieveForAgent = runtimeRetrieve, generation = loadGeneration) {
  return new RagAgent(createRagModel(retrieve, generation));
}
