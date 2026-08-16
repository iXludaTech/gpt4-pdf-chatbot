import type { Document } from '@langchain/core/documents';
import { PineconeStore } from '@langchain/pinecone';
import { config } from '@/config';
import { getEmbeddings } from '@/utils/embeddings';
import { getPineconeIndex } from '@/utils/pinecone-client';

let vectorStore: PineconeStore | null = null;

export async function getVectorStore(): Promise<PineconeStore> {
  if (!vectorStore) {
    vectorStore = await PineconeStore.fromExistingIndex(getEmbeddings(), {
      pineconeIndex: getPineconeIndex(),
      namespace: config.pineconeNamespace,
      textKey: 'text',
    });
  }
  return vectorStore;
}

export async function addDocumentsToVectorStore(documents: Document[]): Promise<void> {
  const store = await getVectorStore();
  await store.addDocuments(documents);
}

export async function clearVectorStore(): Promise<void> {
  const store = await getVectorStore();
  await store.delete({ deleteAll: true, namespace: config.pineconeNamespace });
  vectorStore = null;
}
