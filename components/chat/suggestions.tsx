'use client';

import { MessageSquareText } from 'lucide-react';

type SuggestionsProps = {
  onSelect: (prompt: string) => void;
  disabled: boolean;
};

const SUGGESTIONS = [
  'Summarize the uploaded documents in a few bullet points.',
  'What are the main topics or themes covered?',
  'List the key takeaways and any important dates or numbers.',
  'Compare and contrast the arguments presented in the documents.',
  'Create a short FAQ based on the documents.',
];

export default function Suggestions({
  onSelect,
  disabled,
}: SuggestionsProps) {
  return (
    <div className="animate-fade-in flex flex-col items-center gap-4 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white shadow-lg">
        <MessageSquareText className="h-7 w-7" />
      </div>
      <div>
        <h2 className="text-lg font-semibold tracking-tight">
          Chat with your documents
        </h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Ask anything about the PDFs in your knowledge base — or upload your
          own below.
        </p>
      </div>
      <div className="flex max-w-xl flex-wrap items-center justify-center gap-2">
        {SUGGESTIONS.map((suggestion) => (
          <button
            key={suggestion}
            type="button"
            disabled={disabled}
            onClick={() => onSelect(suggestion)}
            className="rounded-full border border-slate-300 bg-white px-3.5 py-1.5 text-[13px] text-slate-600 transition-colors hover:border-sky-500 hover:bg-sky-50 hover:text-sky-700 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-sky-500 dark:hover:bg-sky-950 dark:hover:text-sky-300"
          >
            {suggestion}
          </button>
        ))}
      </div>
    </div>
  );
}
