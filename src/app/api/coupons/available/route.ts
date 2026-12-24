import { NextResponse } from 'next/server';
import { getActivePublicWooCoupons } from '@/lib/woocommerce-coupons';

export const dynamic = 'force-dynamic';

const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
  Pragma: 'no-cache',
};

export async function GET() {
  const coupons = await getActivePublicWooCoupons();
  return NextResponse.json({ coupons }, { headers: NO_STORE_HEADERS });
}
