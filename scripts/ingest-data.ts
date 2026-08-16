import 'dotenv/config';
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import type { Document } from '@langchain/core/documents';
import { PineconeStore } from '@langchain/pinecone';
import { config } from '@/config';
import { getEmbeddings } from '@/utils/embeddings';
import { getPineconeIndex } from '@/utils/pinecone-client';
import { splitPdfDocument } from '@/utils/pdf-loader';

const DOCS_DIR = path.resolve(process.cwd(), 'docs');

async function findPdfFiles(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true });
  const files: string[] = [];

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await findPdfFiles(fullPath)));
    } else if (entry.isFile() && entry.name.toLowerCase().endsWith('.pdf')) {
      files.push(fullPath);
    }
  }

  return files;
}

export async function run(): Promise<void> {
  const files = await findPdfFiles(DOCS_DIR);

  if (files.length === 0) {
    throw new Error(`No PDF files found inside "${DOCS_DIR}".`);
  }

  console.log(`Found ${files.length} PDF file(s) in docs/`);

  const allDocuments: Document[] = [];

  for (const file of files) {
    const buffer = await readFile(file);
    const documents = await splitPdfDocument(buffer, path.basename(file));
    allDocuments.push(...documents);
    console.log(`  ✓ ${path.basename(file)} -> ${documents.length} chunks`);
  }

  console.log(
    `Embedding ${allDocuments.length} chunks into Pinecone ` +
      `(index: ${process.env.PINECONE_INDEX_NAME}, namespace: ${config.pineconeNamespace})…`,
  );

  await PineconeStore.fromDocuments(allDocuments, getEmbeddings(), {
    pineconeIndex: getPineconeIndex(),
    namespace: config.pineconeNamespace,
    textKey: 'text',
  });

  console.log('Ingestion complete. You can now chat with your documents.');
}

run().catch((error) => {
  console.error('\nIngestion failed:', error);
  process.exit(1);
});
