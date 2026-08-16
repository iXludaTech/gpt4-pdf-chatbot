import { NextRequest, NextResponse } from 'next/server';
import type { UploadResult } from '@/types/chat';
import { config } from '@/config';
import { splitPdfDocument } from '@/utils/pdf-loader';
import { addDocumentsToVectorStore } from '@/utils/vector-store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function isFile(value: unknown): value is File {
  return (
    typeof value === 'object' &&
    value !== null &&
    'name' in value &&
    'arrayBuffer' in value &&
    typeof (value as File).name === 'string' &&
    typeof (value as File).arrayBuffer === 'function'
  );
}

export async function POST(req: NextRequest) {
  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json({ error: 'Invalid multipart form data' }, { status: 400 });
  }

  const files = formData.getAll('files').filter(isFile);

  if (files.length === 0) {
    return NextResponse.json(
      { error: 'No PDF files were provided. Field name must be "files".' },
      { status: 400 },
    );
  }

  const results: UploadResult[] = [];

  for (const file of files) {
    try {
      const isPdf =
        file.name.toLowerCase().endsWith('.pdf') ||
        file.type === 'application/pdf';

      if (!isPdf) {
        results.push({
          name: file.name,
          status: 'error',
          error: 'Only PDF files are supported.',
        });
        continue;
      }

      if (file.size > config.maxUploadBytes) {
        results.push({
          name: file.name,
          status: 'error',
          error: `File exceeds the ${Math.round(
            config.maxUploadBytes / (1024 * 1024),
          )} MB upload limit.`,
        });
        continue;
      }

      const buffer = Buffer.from(await file.arrayBuffer());
      const documents = await splitPdfDocument(buffer, file.name);
      await addDocumentsToVectorStore(documents);

      results.push({
        name: file.name,
        status: 'done',
        chunks: documents.length,
      });
    } catch (error) {
      console.error(`[api/ingest] failed to ingest "${file.name}":`, error);
      results.push({
        name: file.name,
        status: 'error',
        error:
          error instanceof Error ? error.message : 'Failed to ingest file.',
      });
    }
  }

  return NextResponse.json({ results });
}
