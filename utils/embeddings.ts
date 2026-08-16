import { OpenAIEmbeddings } from '@langchain/openai';
import { config } from '@/config';

let embeddings: OpenAIEmbeddings | null = null;

export function getEmbeddings(): OpenAIEmbeddings {
  if (!embeddings) {
    embeddings = new OpenAIEmbeddings({
      model: config.embeddingModel,
    });
  }
  return embeddings;
}
