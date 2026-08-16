import { NextResponse } from 'next/server';
import { config } from '@/config';
import { getPineconeIndex } from '@/utils/pinecone-client';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const index = getPineconeIndex();
    const stats = await index.describeIndexStats();
    const namespaceStats = stats.namespaces?.[config.pineconeNamespace];

    return NextResponse.json({
      namespace: config.pineconeNamespace,
      vectorCount: namespaceStats?.recordCount ?? 0,
    });
  } catch (error) {
    console.error('[api/stats] error:', error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : 'Failed to fetch vector store stats.',
      },
      { status: 500 },
    );
  }
}
