'use client';

import { useCallback, useRef, useState } from 'react';
import {
  CheckCircle2,
  CloudUpload,
  FileText,
  Loader2,
  XCircle,
} from 'lucide-react';
import type { UploadResult } from '@/types/chat';

type PdfUploaderProps = {
  onComplete: (results: UploadResult[]) => void;
  disabled: boolean;
};

type PendingFile = {
  name: string;
  size: number;
  status: 'uploading' | 'done' | 'error';
  chunks?: number;
  error?: string;
};

export default function PdfUploader({
  onComplete,
  disabled,
}: PdfUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [files, setFiles] = useState<PendingFile[]>([]);

  const handleFiles = useCallback(
    async (selected: FileList | File[]) => {
      const list = Array.from(selected);
      if (list.length === 0) return;

      setFiles(
        list.map((file) => ({
          name: file.name,
          size: file.size,
          status: 'uploading' as const,
        })),
      );
      setUploading(true);

      try {
        const formData = new FormData();
        list.forEach((file) => formData.append('files', file));

        const response = await fetch('/api/ingest', {
          method: 'POST',
          body: formData,
        });

        const data = await response.json().catch(() => null);
        const results: UploadResult[] = Array.isArray(data?.results)
          ? data.results
          : [];

        if (!response.ok) {
          const error =
            data?.error ?? 'Upload failed. Check your API configuration.';
          setFiles(
            list.map((file) => ({
              name: file.name,
              size: file.size,
              status: 'error' as const,
              error,
            })),
          );
          onComplete(results);
          return;
        }

        setFiles(
          list.map((file) => {
            const result = results.find((r) => r.name === file.name);
            return {
              name: file.name,
              size: file.size,
              status: result?.status ?? 'error',
              chunks: result?.chunks,
              error: result?.error,
            };
          }),
        );
        onComplete(results);
      } catch (error) {
        const message =
          error instanceof Error ? error.message : 'Upload failed.';
        setFiles(
          list.map((file) => ({
            name: file.name,
            size: file.size,
            status: 'error' as const,
            error: message,
          })),
        );
      } finally {
        setUploading(false);
      }
    },
    [onComplete],
  );

  const formatSize = (bytes: number) => {
    if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <div>
      <input
        ref={inputRef}
        type="file"
        accept="application/pdf,.pdf"
        multiple
        className="hidden"
        onChange={(e) => {
          if (e.target.files) handleFiles(e.target.files);
          e.target.value = '';
        }}
      />

      <button
        type="button"
        disabled={disabled || uploading}
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          if (!disabled && !uploading && e.dataTransfer.files) {
            handleFiles(e.dataTransfer.files);
          }
        }}
        className={`flex w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 py-6 text-center transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
          dragging
            ? 'border-sky-500 bg-sky-50 dark:bg-sky-950/50'
            : 'border-slate-300 hover:border-sky-400 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800/50'
        }`}
      >
        <CloudUpload
          className={`h-6 w-6 ${dragging ? 'text-sky-500' : 'text-slate-400'}`}
        />
        <span className="text-sm font-medium">
          Drop PDFs here or click to browse
        </span>
        <span className="text-xs text-slate-400 dark:text-slate-500">
          Multiple files supported · embedded instantly into your knowledge
          base
        </span>
      </button>

      {files.length > 0 && (
        <ul className="mt-3 space-y-1.5">
          {files.map((file) => (
            <li
              key={file.name}
              className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-800"
            >
              <FileText className="h-3.5 w-3.5 shrink-0 text-slate-400" />
              <span className="min-w-0 flex-1 truncate font-medium">
                {file.name}
              </span>
              <span className="shrink-0 text-slate-400">
                {formatSize(file.size)}
              </span>
              {file.status === 'uploading' && (
                <span className="flex items-center gap-1 text-slate-500">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-sky-500" />
                  Embedding…
                </span>
              )}
              {file.status === 'done' && (
                <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {file.chunks ?? 0} chunks
                </span>
              )}
              {file.status === 'error' && (
                <span
                  className="flex items-center gap-1 truncate text-red-500"
                  title={file.error}
                >
                  <XCircle className="h-3.5 w-3.5 shrink-0" />
                  {file.error ?? 'Failed'}
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
