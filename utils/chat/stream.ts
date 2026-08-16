import type { SourceDoc } from '@/types/chat';

export type StreamChatBody = {
  question: string;
  history: Array<[string, string]>;
  model: string;
  temperature: number;
  topK: number;
};

export type StreamChatHandlers = {
  onSources?: (sources: SourceDoc[]) => void;
  onToken?: (token: string) => void;
  onDone?: (meta: { model: string }) => void;
  onError?: (message: string) => void;
};

function parseEventLine(line: string, handlers: StreamChatHandlers) {
  if (!line.startsWith('data:')) return;
  const payload = line.slice(5).trim();
  if (!payload) return;

  let event: Record<string, unknown>;
  try {
    event = JSON.parse(payload);
  } catch {
    return;
  }

  switch (event.type) {
    case 'sources':
      handlers.onSources?.(Array.isArray(event.sources) ? (event.sources as SourceDoc[]) : []);
      break;
    case 'token':
      if (typeof event.text === 'string') handlers.onToken?.(event.text);
      break;
    case 'done':
      handlers.onDone?.({ model: typeof event.model === 'string' ? event.model : '' });
      break;
    case 'error':
      handlers.onError?.(typeof event.message === 'string' ? event.message : 'Unknown error');
      break;
  }
}

export async function streamChat(
  body: StreamChatBody,
  handlers: StreamChatHandlers,
  signal?: AbortSignal,
): Promise<void> {
  const response = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  });

  if (!response.ok) {
    let message = `Request failed with status ${response.status}`;
    try {
      const data = await response.json();
      if (data?.error) message = data.error;
    } catch {
      // Ignore invalid error payloads.
    }
    throw new Error(message);
  }

  if (!response.body) {
    throw new Error('No response body');
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });

    const events = buffer.split('\n\n');
    buffer = events.pop() ?? '';

    for (const event of events) {
      for (const line of event.split('\n')) {
        parseEventLine(line, handlers);
      }
    }
  }
}
