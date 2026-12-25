import { NextResponse } from 'next/server';
import { getProducts, getCategories } from '@/lib/woocommerce';
import { buildWooSearchParam, matchesProductSearch } from '@/lib/search';

export const dynamic = 'force-dynamic';

const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
  Pragma: 'no-cache',
};

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const rawSearch = (searchParams.get('search') || '').trim();
    const wooSearch = buildWooSearchParam(rawSearch);

    const [products, categories] = await Promise.all([
      getProducts(wooSearch ? { search: wooSearch } : {}),
      getCategories(),
    ]);

    const filteredProducts = rawSearch
      ? products.filter((p) => matchesProductSearch(p, rawSearch))
      : products;

    return NextResponse.json({ products: filteredProducts, categories }, { headers: NO_STORE_HEADERS });
  } catch (error) {
    console.error('Error in /api/products route:', error);
    return NextResponse.json(
      { products: [], categories: [], error: 'Unable to load products from WooCommerce right now.' },
      { status: 502, headers: NO_STORE_HEADERS }
    );
  }
}
