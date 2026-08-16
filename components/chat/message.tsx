'use client';

import { useState } from 'react';
import Markdown from 'react-markdown';
import { Check, Copy, Sparkles, User } from 'lucide-react';
import type { ChatMessage } from '@/types/chat';
import { markdownComponents } from '@/utils/markdown';
import SourceDocs from '@/components/chat/source-docs';

type MessageProps = {
  message: ChatMessage;
  isStreaming?: boolean;
};

export default function Message({ message, isStreaming }: MessageProps) {
  const [copied, setCopied] = useState(false);

  const copyContent = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard unavailable.
    }
  };

  if (message.role === 'user') {
    return (
      <div className="flex justify-end">
        <div className="flex max-w-[85%] items-start gap-3">
          <div className="rounded-2xl rounded-br-sm bg-sky-600 px-4 py-2.5 text-[15px] leading-7 text-white shadow-sm">
            {message.content}
          </div>
          <span className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            <User className="h-4 w-4" />
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-fade-in flex items-start gap-3">
      <span className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-sky-500 to-indigo-600 text-white shadow">
        <Sparkles className="h-4 w-4" />
      </span>

      <div className="min-w-0 flex-1">
        <div className="prose-chat">
          {isStreaming ? (
            <>
              <Markdown components={markdownComponents}>
                {message.content}
              </Markdown>
              {message.content.length > 0 && (
                <span className="animate-blinking-caret" />
              )}
            </>
          ) : (
            <Markdown components={markdownComponents}>
              {message.content || '_No response generated._'}
            </Markdown>
          )}
        </div>

        <div className="mt-2 flex items-center gap-2">
          {message.model && (
            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs text-slate-500 dark:bg-slate-800 dark:text-slate-400">
              {message.model}
            </span>
          )}
          {!isStreaming && message.content && (
            <button
              type="button"
              onClick={copyContent}
              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              aria-label="Copy answer"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-500" /> Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" /> Copy
                </>
              )}
            </button>
          )}
        </div>

        {message.sources && <SourceDocs sources={message.sources} />}
      </div>
    </div>
  );
}
