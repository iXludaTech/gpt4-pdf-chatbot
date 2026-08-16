import { ChatPromptTemplate, MessagesPlaceholder } from '@langchain/core/prompts';
import { ChatOpenAI } from '@langchain/openai';
import type { PineconeStore } from '@langchain/pinecone';
import type { Document } from '@langchain/core/documents';
import { createHistoryAwareRetriever } from '@langchain/classic/chains/history_aware_retriever';
import { getOptionalEnv } from '@/utils/env';
import {
  CONTEXTUALIZE_SYSTEM_PROMPT,
  DEFAULT_QA_SYSTEM_PROMPT,
} from '@/utils/prompts';

export type ChainOptions = {
  model: string;
  temperature: number;
  topK: number;
};

export type RAGChain = {
  /** Rephrases the question using chat history and returns relevant documents. */
  historyAwareRetriever: Awaited<ReturnType<typeof createHistoryAwareRetriever>>;
  /** Chat model used to generate the answer. */
  llm: ChatOpenAI;
  /** Prompt that renders the QA messages (system prompt, history, context). */
  qaPrompt: ChatPromptTemplate;
};

export function formatDocuments(documents: Document[]): string {
  return documents
    .map((doc, index) => {
      const source = doc.metadata.source ?? 'Unknown source';
      const page =
        doc.metadata.page != null ? ` (page ${doc.metadata.page})` : '';
      return `Document ${index + 1} [Source: ${source}${page}]:\n${doc.pageContent}`;
    })
    .join('\n\n---\n\n');
}

export async function makeChain(
  vectorStore: PineconeStore,
  options: ChainOptions,
): Promise<RAGChain> {
  const qaSystemPrompt =
    getOptionalEnv('QA_SYSTEM_PROMPT', DEFAULT_QA_SYSTEM_PROMPT);

  const llm = new ChatOpenAI({
    model: options.model,
    temperature: options.temperature,
    streaming: true,
  });

  const retriever = vectorStore.asRetriever({ k: options.topK });

  const historyAwarePrompt = ChatPromptTemplate.fromMessages([
    ['system', CONTEXTUALIZE_SYSTEM_PROMPT],
    new MessagesPlaceholder('chat_history'),
    ['human', '{input}'],
  ]);

  const historyAwareRetriever = await createHistoryAwareRetriever({
    llm,
    retriever,
    rephrasePrompt: historyAwarePrompt,
  });

  const qaPrompt = ChatPromptTemplate.fromMessages([
    ['system', qaSystemPrompt],
    new MessagesPlaceholder('chat_history'),
    ['human', '{input}'],
  ]);

  return { historyAwareRetriever, llm, qaPrompt };
}
