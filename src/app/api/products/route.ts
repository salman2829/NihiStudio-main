import { NextResponse } from 'next/server';
import { getProducts, getCategories } from '@/lib/woocommerce';

export const dynamic = 'force-dynamic';

const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
  Pragma: 'no-cache',
};

export async function GET() {
  try {
    const [products, categories] = await Promise.all([getProducts(), getCategories()]);
    return NextResponse.json({ products, categories }, { headers: NO_STORE_HEADERS });
  } catch (error) {
    console.error('Error in /api/products route:', error);
    return NextResponse.json(
      { products: [], categories: [], error: 'Unable to load products from WooCommerce right now.' },
      { status: 502, headers: NO_STORE_HEADERS }
    );
  }
}
