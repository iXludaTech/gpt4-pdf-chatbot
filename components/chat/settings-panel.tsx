'use client';

import { SlidersHorizontal, X } from 'lucide-react';
import type { ChatSettings } from '@/types/chat';
import {
  DEFAULT_SETTINGS,
  MAX_TOP_K,
  MIN_TOP_K,
  SUPPORTED_MODELS,
} from '@/utils/constants';

type SettingsPanelProps = {
  settings: ChatSettings;
  onChange: (settings: ChatSettings) => void;
  open: boolean;
  onToggle: () => void;
  onReset: () => void;
};

export default function SettingsPanel({
  settings,
  onChange,
  open,
  onToggle,
  onReset,
}: SettingsPanelProps) {
  const isDefault =
    settings.model === DEFAULT_SETTINGS.model &&
    settings.temperature === DEFAULT_SETTINGS.temperature &&
    settings.topK === DEFAULT_SETTINGS.topK;

  return (
    <div className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full items-center justify-between px-4 py-3 text-left"
        aria-expanded={open}
      >
        <span className="flex items-center gap-2 text-sm font-semibold">
          <SlidersHorizontal className="h-4 w-4 text-sky-600 dark:text-sky-400" />
          Chat settings
        </span>
        <X
          className={`h-4 w-4 text-slate-400 transition-transform ${
            open ? 'rotate-90' : ''
          }`}
        />
      </button>

      {open && (
        <div className="space-y-4 border-t border-slate-200 px-4 py-4 dark:border-slate-800">
          <div>
            <label
              htmlFor="model-select"
              className="mb-1.5 block text-xs font-medium text-slate-500 dark:text-slate-400"
            >
              Model
            </label>
            <select
              id="model-select"
              value={settings.model}
              onChange={(e) =>
                onChange({ ...settings, model: e.target.value })
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/30 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              {SUPPORTED_MODELS.map((model) => (
                <option key={model.id} value={model.id}>
                  {model.label}
                </option>
              ))}
            </select>
            <p className="mt-1.5 text-xs text-slate-400 dark:text-slate-500">
              {SUPPORTED_MODELS.find((m) => m.id === settings.model)
                ?.description ?? 'Custom model'}
            </p>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label
                htmlFor="temperature-slider"
                className="text-xs font-medium text-slate-500 dark:text-slate-400"
              >
                Temperature
              </label>
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                {settings.temperature.toFixed(1)}
              </span>
            </div>
            <input
              id="temperature-slider"
              type="range"
              min={0}
              max={1}
              step={0.1}
              value={settings.temperature}
              onChange={(e) =>
                onChange({
                  ...settings,
                  temperature: Number(e.target.value),
                })
              }
              className="w-full accent-sky-600"
            />
            <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">
              Lower = more focused, higher = more creative.
            </p>
          </div>

          <div>
            <label
              htmlFor="topk-select"
              className="mb-1.5 block text-xs font-medium text-slate-500 dark:text-slate-400"
            >
              Retrieved sources (top K)
            </label>
            <select
              id="topk-select"
              value={settings.topK}
              onChange={(e) =>
                onChange({ ...settings, topK: Number(e.target.value) })
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/30 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              {Array.from(
                { length: MAX_TOP_K - MIN_TOP_K + 1 },
                (_, i) => MIN_TOP_K + i,
              ).map((k) => (
                <option key={k} value={k}>
                  {k} {k === 1 ? 'document' : 'documents'}
                </option>
              ))}
            </select>
            <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">
              Number of document chunks used to answer each question.
            </p>
          </div>

          {!isDefault && (
            <button
              type="button"
              onClick={onReset}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Reset to defaults
            </button>
          )}
        </div>
      )}
    </div>
  );
}
