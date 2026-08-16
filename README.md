# iXludaTech PDF Chatbot

A modern, feature-rich **Retrieval-Augmented Generation (RAG) chatbot** by **iXludaTech** that lets you chat with your PDF documents. Ask questions in natural language and get accurate, source-cited answers — grounded strictly in your own files.

Built on **Next.js (App Router)**, **LangChain 1.x**, **OpenAI**, and **Pinecone**.

---

## Features

- **Chat with your PDFs** — RAG over a Pinecone vector store, with answers grounded in retrieved context only (no hallucinations outside your documents).
- **Conversation-aware retrieval** — a history-aware retriever reformulates follow-up questions so multi-turn chats stay on track.
- **Token-level streaming** — answers stream word-by-word over SSE, with a **Stop** button to interrupt.
- **Source citations** — every answer exposes the exact documents and pages used, with expandable excerpts.
- **Upload PDFs in the browser** — drag & drop files directly into the knowledge base (no CLI needed).
- **Model & generation controls** — pick the model, temperature, and retrieval top-k from the UI.
- **Chat persistence** — messages and settings survive page reloads (localStorage).
- **Dark mode** — theme toggle with no flash on load.
- **Knowledge-base stats** — live vector count in the header.

## Tech Stack

| Layer      | Technology                                                              |
| ---------- | ----------------------------------------------------------------------- |
| Framework  | Next.js 16 (App Router, React 19, Turbopack, TypeScript 5)              |
| LLM        | OpenAI (GPT-4o family) via `@langchain/openai`                          |
| Retrieval  | LangChain 1.x (`@langchain/core`, `@langchain/classic`)                 |
| Vector DB  | Pinecone (`@pinecone-database/pinecone` v5 + `@langchain/pinecone`)     |
| Parsing    | `pdf-parse` v2 + `RecursiveCharacterTextSplitter`                       |
| Styling    | Tailwind CSS 3 (dark mode via class strategy)                           |

## How It Works

1. **Ingest** — PDFs are parsed page-by-page, split into overlapping chunks (1,000 chars, 200 overlap), and embedded into a Pinecone namespace via `text-embedding-3-small`.
2. **Retrieve** — on each question, the history-aware retriever rephrases it using chat history and fetches the top-k most similar chunks.
3. **Generate** — the system prompt + history + context are sent to the chat model, which streams the answer token-by-token while referencing its sources.

## Prerequisites

- **Node.js ≥ 20** (verified with Node 24) and npm.
- An **OpenAI API key** — [platform.openai.com](https://platform.openai.com/api-keys).
- A **Pinecone account** — [app.pinecone.io](https://app.pinecone.io).

## Getting Started

### 1. Clone and install

```bash
git clone https://github.com:iXludaTech/gpt4-pdf-chatbot.git
cd gpt4-pdf-chatbot
npm install
```

> The repo ships a `package-lock.json` for npm. If you prefer pnpm, run `pnpm install` instead (it will generate its own lockfile).

### 2. Configure environment

```bash
cp .env.example .env        # macOS / Linux
copy .env.example .env      # Windows
```

Fill in your keys:

```env
OPENAI_API_KEY=sk-...
PINECONE_API_KEY=...
PINECONE_INDEX_NAME=your-index-name
```

Optional overrides (see [Configuration](#configuration)): `OPENAI_MODEL`, `OPENAI_EMBEDDING_MODEL`, `PINECONE_NAMESPACE`, `MAX_CHAT_HISTORY`, `QA_SYSTEM_PROMPT`.

### 3. Create the Pinecone index

Create a new index in the Pinecone console:

- **Dimensions:** `1536` (required for `text-embedding-3-small`)
- **Metric:** `cosine`
- **Type:** serverless (any supported cloud/region), or pod-based

Note the index name and add it to `.env`. The namespace defaults to `pdf-knowledge-base` (created automatically on first ingest).

### 4. Ingest your documents

Drop PDFs into the `docs/` folder (subfolders are supported), then:

```bash
npm run ingest
```

The script embeds every PDF and stores the chunks in Pinecone. You'll see a per-file chunk count.

**Alternative:** once the app is running, use the **Add documents** button in the UI to upload PDFs directly — no CLI needed.

### 5. Run the app

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) and start chatting with your documents.

## Usage

- Type a question in the composer (`Shift+Enter` for a new line). Answers stream in live.
- **Stop** interrupts generation and keeps the partial answer.
- **Settings** lets you change the model, temperature (0–1), and top-k (number of retrieved chunks).
- **New chat** clears the thread; past chats are restored on reload.
- **Add documents** uploads PDFs into the knowledge base from the browser.
- The header shows the live vector count, and the knowledge-base banner appears when it's empty.

## API Reference

### `POST /api/chat`

Question + settings + history in; a Server-Sent-Events stream out.

**Request body**

```json
{
  "question": "What was the holding in Morse v. Frederick?",
  "model": "gpt-4o",
  "temperature": 0.3,
  "topK": 4,
  "history": [["previous question", "previous answer"], ["...", "..."]]
}
```

**SSE events** (each line is `data: <json>\n\n`)

| Event | Payload                                        | Meaning                              |
| ----- | ---------------------------------------------- | ------------------------------------ |
| `sources` | `{ type, sources: SourceDoc[] }`           | Retrieved context used for the answer |
| `token`   | `{ type, text: string }`                   | One chunk of the answer text          |
| `done`    | `{ type, model: string }`                  | Generation finished                   |
| `error`   | `{ type, message: string }`                | Something went wrong                  |

### `POST /api/ingest`

Multipart upload (`files` field, one or more `.pdf`). Each file is parsed, split, and embedded on the fly. Returns `{ results: [{ name, status: "done"|"error", chunks?, error? }] }`. Default per-file limit: 25 MB.

### `GET /api/stats`

Returns `{ namespace, vectorCount }` for the configured Pinecone namespace.

## Project Structure

```
app/
  api/
    chat/route.ts      # SSE chat endpoint (retrieve + stream)
    ingest/route.ts    # browser PDF upload → embed
    stats/route.ts     # vector-count stats
  layout.tsx           # root layout, theme init, metadata
  page.tsx             # home page (header, chat, footer)
  globals.css
components/
  chat/                # Chat, Message, Composer, SettingsPanel, SourceDocs, Suggestions
  upload/              # drag & drop PDF uploader
  site-header.tsx      # branding, theme toggle
  site-footer.tsx
utils/
  makechain.ts         # history-aware retriever + QA prompt + streaming model
  pdf-loader.ts        # pdf-parse v2 integration + text splitting
  vector-store.ts      # PineconeStore helpers (get, add, clear)
  pinecone-client.ts   # Pinecone client/index factory
  embeddings.ts        # OpenAI embeddings factory
  history.ts           # chat history → message pairs
  prompts.ts           # default system prompts
  chat/stream.ts       # client-side SSE reader
  markdown.tsx         # react-markdown components
config/index.ts        # runtime config (namespace, models, limits)
scripts/ingest-data.ts # CLI ingest of docs/
types/chat.ts          # shared types
```

## Configuration

All configuration is environment-based (`.env`).

| Variable                 | Default                 | Description                                            |
| ------------------------ | ----------------------- | ------------------------------------------------------ |
| `OPENAI_API_KEY`         | — (required)            | OpenAI API key.                                        |
| `PINECONE_API_KEY`       | — (required)            | Pinecone API key.                                      |
| `PINECONE_INDEX_NAME`    | — (required)            | Pinecone index name.                                   |
| `PINECONE_NAMESPACE`     | `pdf-knowledge-base`    | Namespace for vectors.                                 |
| `OPENAI_MODEL`           | `gpt-4o`                | Default chat model (UI can override).                  |
| `OPENAI_EMBEDDING_MODEL` | `text-embedding-3-small`| Embedding model used at ingest time.                   |
| `MAX_CHAT_HISTORY`       | `12`                    | Max question/answer turns sent as chat history.        |
| `QA_SYSTEM_PROMPT`       | (built-in)              | Custom system prompt for the QA model.                 |
| `MAX_UPLOAD_BYTES`       | `25 MB`                 | Per-file upload limit for `/api/ingest`.               |

## Customization

- **System prompt** — edit the default in `utils/prompts.ts`, or override at runtime with `QA_SYSTEM_PROMPT`.
- **Chunking** — tune chunk size/overlap in `utils/pdf-loader.ts` (`DEFAULT_CHUNK_SIZE` / `DEFAULT_CHUNK_OVERLAP`).
- **Retrieval** — top-k is exposed in the UI; adjust the min/max in `utils/constants.ts`.
- **Models** — the settings panel offers the GPT-4o family; add/remove entries in `utils/constants.ts` (`SUPPORTED_MODELS`).

## Troubleshooting

- **No answer / empty knowledge base** — ensure you've run `npm run ingest` or uploaded PDFs; check the header vector count.
- **"Missing required environment variable"** — `.env` isn't populated; copy `.env.example` to `.env` and fill in the keys.
- **Pinecone errors** — confirm the index has **1536 dimensions** (for the default embedding model) and that `PINECONE_INDEX_NAME` matches the console exactly.
- **Upload rejected** — files must be `.pdf` and under the upload limit; scanned/OCR-only PDFs may contain no extractable text.
- **429 / rate limits** — check your OpenAI quota and billing.
- **Port in use** — start Next on another port with `npm run dev -- -p 3001`.

## License

MIT © iXludaTech. Frontend inspiration from [langchain-chat-nextjs](https://github.com/zahidkhawaja/langchain-chat-nextjs).
