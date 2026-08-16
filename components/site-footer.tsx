export default function SiteFooter() {
  return (
    <footer className="border-t border-slate-200 py-6 dark:border-slate-800">
      <div className="mx-auto flex w-full max-w-4xl flex-col items-center gap-2 px-4 text-center text-xs text-slate-500 dark:text-slate-400 sm:flex-row sm:justify-between sm:text-left sm:px-6">
        <p>
          &copy; {new Date().getFullYear()}{' '}
          <span className="font-semibold text-slate-700 dark:text-slate-200">
            iXludaTech
          </span>
          . All rights reserved.
        </p>
        <p>
          Built with Next.js, LangChain, OpenAI &amp; Pinecone · RAG chatbot
        </p>
      </div>
    </footer>
  );
}
