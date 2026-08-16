'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Database,
  RotateCcw,
  SlidersHorizontal,
  TriangleAlert,
  Upload,
} from 'lucide-react';
import type { ChatMessage, ChatSettings, SourceDoc } from '@/types/chat';
import { DEFAULT_SETTINGS } from '@/utils/constants';
import { streamChat } from '@/utils/chat/stream';
import Message from '@/components/chat/message';
import Composer from '@/components/chat/composer';
import SettingsPanel from '@/components/chat/settings-panel';
import Suggestions from '@/components/chat/suggestions';
import PdfUploader from '@/components/upload/pdf-uploader';

const MESSAGES_KEY = 'ixludatech-chat-messages';
const SETTINGS_KEY = 'ixludatech-chat-settings';

type VectorStats = {
  namespace: string;
  vectorCount: number;
};

function uid(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function buildHistory(messages: ChatMessage[]): Array<[string, string]> {
  const pairs: Array<[string, string]> = [];
  for (let i = 0; i < messages.length; i += 1) {
    if (messages[i].role === 'user') {
      const next = messages[i + 1];
      if (next && next.role === 'assistant') {
        pairs.push([messages[i].content, next.content]);
        i += 1;
      }
    }
  }
  return pairs;
}

function safeStorageGet<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw == null) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeStorageSet(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage unavailable (private mode, quota, etc.).
  }
}

export default function Chat() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [settings, setSettings] = useState<ChatSettings>(DEFAULT_SETTINGS);
  const [hydrated, setHydrated] = useState(false);

  const [draft, setDraft] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [pendingContent, setPendingContent] = useState('');

  const [error, setError] = useState<string | null>(null);
  const [stats, setStats] = useState<VectorStats | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [showUploader, setShowUploader] = useState(false);

  const abortRef = useRef<AbortController | null>(null);
  const pendingTextRef = useRef('');
  const pendingSourcesRef = useRef<SourceDoc[]>([]);
  const endRef = useRef<HTMLDivElement>(null);

  // Hydrate persisted chat state from localStorage after mount. This must run
  // in an effect so the server-rendered HTML stays empty (no hydration
  // mismatch). The synchronous setState here is intentional.
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    setMessages(safeStorageGet<ChatMessage[]>(MESSAGES_KEY, []));
    setSettings((prev) => ({ ...prev, ...safeStorageGet(SETTINGS_KEY, {}) }));
    setHydrated(true);
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  useEffect(() => {
    if (!hydrated) return;
    safeStorageSet(MESSAGES_KEY, messages);
  }, [messages, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    safeStorageSet(SETTINGS_KEY, settings);
  }, [settings, hydrated]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, pendingContent]);

  const fetchStats = useCallback(async (): Promise<VectorStats | null> => {
    try {
      const response = await fetch('/api/stats');
      if (!response.ok) return null;
      const data = await response.json();
      if (typeof data?.vectorCount === 'number') return data as VectorStats;
      return null;
    } catch {
      // Stats are non-critical.
      return null;
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetchStats().then((data) => {
      if (!cancelled && data) setStats(data);
    });
    return () => {
      cancelled = true;
    };
  }, [fetchStats]);

  const finalizeAssistantMessage = useCallback(
    (content: string, sources: SourceDoc[], model: string) => {
      const message: ChatMessage = {
        id: uid(),
        role: 'assistant',
        content,
        sources: sources.length > 0 ? sources : undefined,
        model: model || undefined,
        createdAt: Date.now(),
      };
      setMessages((prev) => [...prev, message]);
    },
    [],
  );

  const handleSend = useCallback(
    async (question?: string) => {
      const trimmed = (question ?? draft).trim();
      if (!trimmed || isStreaming) return;

      setError(null);
      setDraft('');
      setShowSettings(false);
      setShowUploader(false);

      const userMessage: ChatMessage = {
        id: uid(),
        role: 'user',
        content: trimmed,
        createdAt: Date.now(),
      };
      setMessages((prev) => [...prev, userMessage]);

      const controller = new AbortController();
      abortRef.current = controller;

      pendingTextRef.current = '';
      pendingSourcesRef.current = [];
      setPendingContent('');
      setIsStreaming(true);

      try {
        await streamChat(
          {
            question: trimmed,
            history: buildHistory(messages),
            model: settings.model,
            temperature: settings.temperature,
            topK: settings.topK,
          },
          {
            onSources: (sources) => {
              pendingSourcesRef.current = sources;
            },
            onToken: (token) => {
              pendingTextRef.current += token;
              setPendingContent(pendingTextRef.current);
            },
            onDone: (meta) => {
              finalizeAssistantMessage(
                pendingTextRef.current,
                pendingSourcesRef.current,
                meta.model || settings.model,
              );
              setIsStreaming(false);
              setPendingContent('');
            },
            onError: (message) => {
              setError(message);
              setIsStreaming(false);
              setPendingContent('');
            },
          },
          controller.signal,
        );
      } catch (caught) {
        const aborted = caught instanceof DOMException && caught.name === 'AbortError';
        if (aborted) {
          finalizeAssistantMessage(
            pendingTextRef.current,
            pendingSourcesRef.current,
            settings.model,
          );
        } else {
          setError(caught instanceof Error ? caught.message : 'Request failed.');
        }
        setIsStreaming(false);
        setPendingContent('');
      } finally {
        abortRef.current = null;
      }
    },
    [draft, isStreaming, messages, settings, finalizeAssistantMessage],
  );

  const handleStop = useCallback(() => {
    abortRef.current?.abort();
  }, []);

  const handleClear = useCallback(() => {
    handleStop();
    setMessages([]);
    setError(null);
    setPendingContent('');
  }, [handleStop]);

  const handleUploadComplete = useCallback(() => {
    setShowUploader(false);
    fetchStats().then((data) => {
      if (data) setStats(data);
    });
  }, [fetchStats]);

  const hasMessages = messages.length > 0 || isStreaming;
  const isEmptyKnowledgeBase = stats !== null && stats.vectorCount === 0;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2 pt-4 sm:pt-6">
        <button
          type="button"
          onClick={() => setShowUploader((prev) => !prev)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-3 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-sky-500"
        >
          <Upload className="h-4 w-4" />
          {showUploader ? 'Close' : 'Add documents'}
        </button>
        <button
          type="button"
          onClick={() => setShowSettings((prev) => !prev)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <SlidersHorizontal className="h-4 w-4" />
          Settings
        </button>

        {stats && (
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-400">
            <Database className="h-3.5 w-3.5" />
            {stats.vectorCount.toLocaleString()}{' '}
            {stats.vectorCount === 1 ? 'vector' : 'vectors'}
          </span>
        )}

        <div className="flex-1" />

        <button
          type="button"
          onClick={handleClear}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <RotateCcw className="h-4 w-4" />
          New chat
        </button>
      </div>

      {showUploader && (
        <section className="animate-fade-in">
          <PdfUploader
            onComplete={handleUploadComplete}
            disabled={isStreaming}
          />
        </section>
      )}

      {showSettings && (
        <section className="animate-fade-in">
          <SettingsPanel
            settings={settings}
            onChange={setSettings}
            open={showSettings}
            onToggle={() => setShowSettings(false)}
            onReset={() => setSettings(DEFAULT_SETTINGS)}
          />
        </section>
      )}

      {isEmptyKnowledgeBase && (
        <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300">
          <TriangleAlert className="h-4 w-4 shrink-0" />
          <span>
            Your knowledge base is empty. Use{' '}
            <button
              type="button"
              onClick={() => setShowUploader(true)}
              className="font-semibold underline underline-offset-2"
            >
              Add documents
            </button>{' '}
            to upload PDFs, or run the ingest script.
          </span>
        </div>
      )}

      <section className="flex min-h-[55vh] flex-col overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="flex-1 space-y-6 p-4 sm:p-6">
          {!hasMessages && (
            <div className="flex h-full min-h-[40vh] items-center justify-center">
              <Suggestions onSelect={handleSend} disabled={isStreaming} />
            </div>
          )}

          {messages.map((message) => (
            <Message key={message.id} message={message} />
          ))}

          {isStreaming && (
            <Message
              message={{
                id: 'streaming',
                role: 'assistant',
                content: pendingContent,
              }}
              isStreaming
            />
          )}

          <div ref={endRef} />
        </div>

        <Composer
          value={draft}
          onChange={setDraft}
          onSubmit={() => handleSend()}
          onStop={handleStop}
          isStreaming={isStreaming}
        />
      </section>

      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
          <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />
          <div className="min-w-0">
            <p className="font-semibold">Something went wrong</p>
            <p className="break-words">{error}</p>
          </div>
          <button
            type="button"
            onClick={() => setError(null)}
            className="ml-auto text-red-400 transition-colors hover:text-red-600"
            aria-label="Dismiss error"
          >
            ✕
          </button>
        </div>
      )}
    </div>
  );
}
