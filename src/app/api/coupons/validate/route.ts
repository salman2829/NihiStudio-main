import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { verifySessionToken } from '@/lib/woocommerce-auth';
import { validateWooCoupon } from '@/lib/woocommerce-coupons';
import { CartItem } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const code = typeof body.code === 'string' ? body.code : '';
    const items: CartItem[] = Array.isArray(body.items) ? body.items : [];
    const currency = body.currency === 'USD' ? 'USD' : 'INR';

    const cookieStore = await cookies();
    const sessionCookie = cookieStore.get('nihi_session')?.value;
    const session = sessionCookie ? verifySessionToken(sessionCookie) : null;

    const result = await validateWooCoupon({
      code,
      items,
      currency,
      userEmail: session?.email || null,
      userId: session?.id ?? null,
    });

    if (!result.valid) {
      return NextResponse.json(
        { valid: false, error: result.error || 'Invalid coupon code.' },
        { status: 400 }
      );
    }

    return NextResponse.json({
      valid: true,
      coupon: result.coupon,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Coupon validation failed';
    return NextResponse.json({ valid: false, error: message }, { status: 500 });
  }
}
