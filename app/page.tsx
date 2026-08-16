import Chat from '@/components/chat/chat';
import SiteFooter from '@/components/site-footer';
import SiteHeader from '@/components/site-header';

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 pb-6 sm:px-6">
        <Chat />
      </main>
      <SiteFooter />
    </div>
  );
}
