import { NextRequest, NextResponse } from 'next/server';
import { getProductBySlug } from '@/lib/woocommerce';

export const dynamic = 'force-dynamic';

const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
  Pragma: 'no-cache',
};

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const product = await getProductBySlug(slug);
    if (!product) {
      return NextResponse.json({ error: 'Product not found' }, { status: 404, headers: NO_STORE_HEADERS });
    }
    return NextResponse.json({ product }, { headers: NO_STORE_HEADERS });
  } catch (error) {
    console.error('Error in /api/products/[slug] route:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500, headers: NO_STORE_HEADERS });
  }
}
