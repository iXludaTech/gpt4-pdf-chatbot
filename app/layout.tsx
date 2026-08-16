import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import '@/app/globals.css';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

export const metadata: Metadata = {
  title: {
    default: 'iXludaTech PDF Chatbot',
    template: '%s · iXludaTech PDF Chatbot',
  },
  description:
    'Chat with your PDF documents using AI. A RAG chatbot by iXludaTech powered by Next.js, LangChain, OpenAI and Pinecone.',
  applicationName: 'iXludaTech PDF Chatbot',
  authors: [{ name: 'iXludaTech' }],
  creator: 'iXludaTech',
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f8fafc' },
    { media: '(prefers-color-scheme: dark)', color: '#020617' },
  ],
};

const themeInitScript = `(function () {
  try {
    var stored = localStorage.getItem('ixludatech-theme');
    var dark = stored
      ? stored === 'dark'
      : window.matchMedia('(prefers-color-scheme: dark)').matches;
    document.documentElement.classList.toggle('dark', dark);
  } catch (e) {}
})();`;

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className={`${inter.variable} font-sans antialiased`}>
        {children}
      </body>
    </html>
  );
}
