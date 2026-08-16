import { NextRequest, NextResponse } from 'next/server';
import { getVectorStore } from '@/utils/vector-store';
import { makeChain, formatDocuments } from '@/utils/makechain';
import { historyToMessages } from '@/utils/history';
import { config } from '@/config';
import { DEFAULT_SETTINGS, MAX_TOP_K, MIN_TOP_K } from '@/utils/constants';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MODEL_PATTERN = /^[a-zA-Z0-9._-]{1,64}$/;

const SSE_HEADERS = {
  'Content-Type': 'text/event-stream; charset=utf-8',
  'Cache-Control': 'no-cache, no-transform',
  Connection: 'keep-alive',
  'X-Accel-Buffering': 'no',
};

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(Math.max(value, min), max);
}

function messageContentToString(content: unknown): string {
  if (typeof content === 'string') return content;
  if (Array.isArray(content)) {
    return content
      .map((block) => {
        if (typeof block === 'string') return block;
        if (
          block &&
          typeof block === 'object' &&
          'text' in block &&
          typeof (block as { text?: unknown }).text === 'string'
        ) {
          return (block as { text: string }).text;
        }
        return '';
      })
      .join('');
  }
  return '';
}

export async function POST(req: NextRequest) {
  let body: Record<string, unknown> | null = null;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const question = typeof body?.question === 'string' ? body.question.trim() : '';
  if (!question) {
    return NextResponse.json({ error: 'No question in the request' }, { status: 400 });
  }

  const sanitizedQuestion = question.replaceAll('\n', ' ');

  const model =
    typeof body?.model === 'string' && MODEL_PATTERN.test(body.model)
      ? body.model
      : config.defaultModel;

  const temperature =
    typeof body?.temperature === 'number'
      ? clamp(body.temperature, 0, 1)
      : DEFAULT_SETTINGS.temperature;

  const topK =
    typeof body?.topK === 'number'
      ? Math.round(clamp(body.topK, MIN_TOP_K, MAX_TOP_K))
      : DEFAULT_SETTINGS.topK;

  const history: Array<[string, string]> = Array.isArray(body?.history)
    ? (body.history as Array<[string, string]>)
    : [];

  const encoder = new TextEncoder();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (payload: Record<string, unknown>) => {
        try {
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify(payload)}\n\n`),
          );
        } catch {
          // Stream already closed.
        }
      };

      try {
        const vectorStore = await getVectorStore();
        const chain = await makeChain(vectorStore, {
          model,
          temperature,
          topK,
        });

        const chatHistory = historyToMessages(history);

        const docs = await chain.historyAwareRetriever.invoke(
          { input: sanitizedQuestion, chat_history: chatHistory },
          { signal: req.signal },
        );

        send({
          type: 'sources',
          sources: docs.map((doc) => ({
            pageContent: doc.pageContent,
            metadata: doc.metadata,
          })),
        });

        const iterator = await chain.llm.stream(
          await chain.qaPrompt.invoke({
            input: sanitizedQuestion,
            chat_history: chatHistory,
            context: formatDocuments(docs),
          }),
          { signal: req.signal },
        );

        for await (const chunk of iterator) {
          const token = messageContentToString(chunk.content);
          if (token) {
            send({ type: 'token', text: token });
          }
        }

        send({ type: 'done', model });
      } catch (error) {
        if (req.signal.aborted) {
          return;
        }
        console.error('[api/chat] error:', error);
        const message =
          error instanceof Error
            ? error.message
            : 'An unexpected error occurred while generating the answer.';
        send({ type: 'error', message });
      } finally {
        try {
          controller.close();
        } catch {
          // Already closed.
        }
      }
    },
    cancel() {
      // Client disconnected; LangChain aborts via req.signal.
    },
  });

  return new Response(stream, { headers: SSE_HEADERS });
}
