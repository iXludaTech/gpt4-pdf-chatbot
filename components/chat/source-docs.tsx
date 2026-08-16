'use client';

import { useState } from 'react';
import { ChevronDown, FileText } from 'lucide-react';
import type { SourceDoc } from '@/types/chat';

function describeSource(doc: SourceDoc) {
  const metadata = doc.metadata ?? {};
  const source =
    typeof metadata.source === 'string' ? metadata.source : 'Unknown source';
  const page = typeof metadata.page === 'number' ? metadata.page : null;
  return { source, page };
}

function truncate(content: string, maxLength = 1400) {
  if (content.length <= maxLength) return content;
  return `${content.slice(0, maxLength)}\n\n… (truncated)`;
}

export default function SourceDocs({ sources }: { sources: SourceDoc[] }) {
  const [expanded, setExpanded] = useState(false);

  if (sources.length === 0) return null;

  return (
    <div className="mt-3 overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800">
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        className="flex w-full items-center justify-between gap-2 bg-slate-100 px-4 py-2.5 text-left text-sm font-medium text-slate-700 transition-colors hover:bg-slate-200 dark:bg-slate-800/60 dark:text-slate-200 dark:hover:bg-slate-800"
        aria-expanded={expanded}
      >
        <span className="flex items-center gap-2">
          <FileText className="h-4 w-4 text-sky-600 dark:text-sky-400" />
          Sources ({sources.length})
        </span>
        <ChevronDown
          className={`h-4 w-4 text-slate-400 transition-transform ${
            expanded ? 'rotate-180' : ''
          }`}
        />
      </button>

      {expanded && (
        <div className="divide-y divide-slate-200 dark:divide-slate-800">
          {sources.map((doc, index) => {
            const { source, page } = describeSource(doc);
            return (
              <details key={index} className="group">
                <summary className="flex cursor-pointer items-center justify-between gap-2 bg-white px-4 py-2.5 text-sm text-slate-600 hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/60">
                  <span className="truncate">
                    <span className="font-semibold text-slate-800 dark:text-slate-100">
                      Source {index + 1}
                    </span>
                    <span className="mx-2 text-slate-400">·</span>
                    {source}
                    {page != null && (
                      <>
                        <span className="mx-2 text-slate-400">·</span>
                        page {page}
                      </>
                    )}
                  </span>
                  <ChevronDown className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-open:rotate-180" />
                </summary>
                <div className="whitespace-pre-wrap border-t border-slate-200 bg-slate-50 px-4 py-3 text-sm leading-6 text-slate-700 dark:border-slate-800 dark:bg-slate-950/50 dark:text-slate-300">
                  {truncate(doc.pageContent)}
                </div>
              </details>
            );
          })}
        </div>
      )}
    </div>
  );
}
