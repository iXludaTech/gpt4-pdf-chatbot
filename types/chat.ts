export type SourceDoc = {
  pageContent: string;
  metadata: Record<string, unknown>;
};

export type ChatMessage = {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  sources?: SourceDoc[];
  model?: string;
  createdAt?: number;
};

export type ChatSettings = {
  model: string;
  temperature: number;
  topK: number;
};

export type UploadResult = {
  name: string;
  status: 'done' | 'error';
  chunks?: number;
  error?: string;
};
