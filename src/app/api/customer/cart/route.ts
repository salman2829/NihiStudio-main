import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import {
  verifySessionToken,
  getUserCartAndWishlist,
  saveUserCartAndWishlist,
} from '@/lib/woocommerce-auth';
import { CartItem, AppliedCoupon } from '@/lib/types';

export const dynamic = 'force-dynamic';

function sanitizeCart(raw: unknown): CartItem[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is CartItem => {
      return Boolean(
        item &&
          typeof item === 'object' &&
          typeof (item as CartItem).id === 'string' &&
          typeof (item as CartItem).productId === 'string' &&
          typeof (item as CartItem).quantity === 'number' &&
          (item as CartItem).quantity > 0
      );
    })
    .map((item) => ({
      ...item,
      quantity: Math.max(1, Math.min(99, Math.floor(item.quantity))),
    }));
}

function sanitizeWishlist(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return Array.from(new Set(raw.filter((id): id is string => typeof id === 'string' && id.trim().length > 0)));
}

function sanitizeCoupon(raw: unknown): AppliedCoupon | null {
  if (!raw || typeof raw !== 'object') return null;
  const c = raw as AppliedCoupon;
  if (typeof c.code !== 'string' || !c.code.trim()) return null;
  return c;
}

export async function GET() {
  try {
    const cookieStore = await cookies();
    const sessionCookie = cookieStore.get('nihi_session');

    if (!sessionCookie || !sessionCookie.value) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const session = verifySessionToken(sessionCookie.value);
    if (!session || !session.id) {
      return NextResponse.json({ error: 'Invalid session' }, { status: 401 });
    }

    const record = await getUserCartAndWishlist(session.id, session.email);
    return NextResponse.json({
      cart: sanitizeCart(record.cart),
      wishlist: sanitizeWishlist(record.wishlist),
      appliedCoupon: sanitizeCoupon(record.appliedCoupon),
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to load cart';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const cookieStore = await cookies();
    const sessionCookie = cookieStore.get('nihi_session');

    if (!sessionCookie || !sessionCookie.value) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const session = verifySessionToken(sessionCookie.value);
    if (!session || !session.id) {
      return NextResponse.json({ error: 'Invalid session' }, { status: 401 });
    }

    const body = await request.json();
    const existing = await getUserCartAndWishlist(session.id, session.email);

    const cart = body.cart !== undefined ? sanitizeCart(body.cart) : sanitizeCart(existing.cart);
    const wishlist = body.wishlist !== undefined ? sanitizeWishlist(body.wishlist) : sanitizeWishlist(existing.wishlist);
    const appliedCoupon =
      body.appliedCoupon !== undefined
        ? sanitizeCoupon(body.appliedCoupon)
        : sanitizeCoupon(existing.appliedCoupon);

    const saved = await saveUserCartAndWishlist(session.id, session.email, {
      cart,
      wishlist,
      appliedCoupon,
    });
    return NextResponse.json({
      success: true,
      cart: saved.cart,
      wishlist: saved.wishlist,
      appliedCoupon: saved.appliedCoupon || null,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to save cart';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
