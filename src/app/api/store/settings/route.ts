import { NextResponse } from 'next/server';
import { getLiveStoreSettings } from '@/lib/woocommerce-settings';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const settings = await getLiveStoreSettings();
    return NextResponse.json(settings, {
      headers: {
        'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
      },
    });
  } catch (error: unknown) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to load store settings' },
      { status: 500 }
    );
  }
}
