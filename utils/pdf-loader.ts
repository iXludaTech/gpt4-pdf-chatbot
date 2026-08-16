import { Document } from '@langchain/core/documents';
import { RecursiveCharacterTextSplitter } from '@langchain/textsplitters';

const DEFAULT_CHUNK_SIZE = 1000;
const DEFAULT_CHUNK_OVERLAP = 200;

export type PdfParseOptions = {
  chunkSize?: number;
  chunkOverlap?: number;
};

/**
 * Parses a PDF from a raw buffer and returns one Document per page,
 * including source and page metadata for precise citations.
 */
export async function parsePdfBuffer(
  raw: Buffer,
  source: string,
): Promise<Document[]> {
  const { PDFParse } = await import('pdf-parse');

  const parser = new PDFParse({ data: new Uint8Array(raw) });
  const { pages, total } = await parser.getText();

  return pages.map((page) => {
    const content = page.text ?? '';
    return new Document({
      pageContent: content,
      metadata: {
        source,
        page: page.num,
        totalPages: total,
      },
    });
  });
}

/**
 * Parses a PDF and splits it into overlapping chunks ready for embedding.
 */
export async function splitPdfDocument(
  raw: Buffer,
  source: string,
  options: PdfParseOptions = {},
): Promise<Document[]> {
  const pageDocs = await parsePdfBuffer(raw, source);

  const splitter = new RecursiveCharacterTextSplitter({
    chunkSize: options.chunkSize ?? DEFAULT_CHUNK_SIZE,
    chunkOverlap: options.chunkOverlap ?? DEFAULT_CHUNK_OVERLAP,
  });

  return splitter.splitDocuments(pageDocs);
}
