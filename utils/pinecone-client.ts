import { Pinecone } from '@pinecone-database/pinecone';
import { getRequiredEnv } from '@/utils/env';

let client: Pinecone | null = null;

export function getPineconeClient(): Pinecone {
  if (!client) {
    const apiKey = getRequiredEnv('PINECONE_API_KEY');
    client = new Pinecone({ apiKey });
  }
  return client;
}

export function getPineconeIndex() {
  const indexName = getRequiredEnv('PINECONE_INDEX_NAME');
  return getPineconeClient().Index(indexName);
}
