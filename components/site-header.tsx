import Link from 'next/link';
import { FileStack } from 'lucide-react';
import ThemeToggle from '@/components/theme-toggle';

export default function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/80 backdrop-blur dark:border-slate-800 dark:bg-slate-950/80">
      <div className="mx-auto flex h-16 w-full max-w-4xl items-center justify-between px-4 sm:px-6">
        <Link
          href="/"
          className="group flex items-center gap-2.5"
          aria-label="iXludaTech PDF Chatbot home"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white shadow-md transition-transform group-hover:scale-105">
            <FileStack className="h-5 w-5" />
          </span>
          <span className="flex flex-col leading-tight">
            <span className="text-[15px] font-bold tracking-tight">
              iXludaTech
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              PDF Chatbot
            </span>
          </span>
        </Link>

        <div className="flex items-center gap-3">
          <span className="hidden text-xs text-slate-500 dark:text-slate-400 sm:block">
            Chat with your documents using AI
          </span>
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
