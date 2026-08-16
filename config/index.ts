export const config = {
  /** Namespace used to store and query vectors in the Pinecone index. */
  pineconeNamespace: process.env.PINECONE_NAMESPACE ?? 'pdf-knowledge-base',

  /** Embedding model used to index documents. */
  embeddingModel: process.env.OPENAI_EMBEDDING_MODEL ?? 'text-embedding-3-small',

  /** Default model used when the client does not specify one. */
  defaultModel: process.env.OPENAI_MODEL ?? 'gpt-4o',

  /** Maximum number of (question, answer) turns kept as chat history. */
  maxChatHistory: Number(process.env.MAX_CHAT_HISTORY ?? 12),

  /** Maximum upload size per file, in bytes (default 25 MB). */
  maxUploadBytes: Number(process.env.MAX_UPLOAD_BYTES ?? 25 * 1024 * 1024),
};
