import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';

export const dynamic = 'force-dynamic';

function verifyWooSignature(rawBody: string, signatureHeader: string | null, secret: string): boolean {
  if (!secret) return true; // Warned in logs; set WOOCOMMERCE_WEBHOOK_SECRET in production
  if (!signatureHeader) return false;
  const expected = crypto.createHmac('sha256', secret).update(rawBody, 'utf8').digest('base64');
  const a = Buffer.from(expected);
  const b = Buffer.from(signatureHeader);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

/**
 * WooCommerce Webhook Receiver for instant storefront cache invalidation.
 * Configure in wp-admin -> WooCommerce -> Settings -> Advanced -> Webhooks:
 *   Topics: product.created, product.updated, product.deleted,
 *           order.created, order.updated, coupon.created, coupon.updated, coupon.deleted
 *   Delivery URL: https://www.nihistudio.com/api/webhooks/woocommerce
 *   Secret: match WOOCOMMERCE_WEBHOOK_SECRET env variable
 */
export async function POST(request: Request) {
  try {
    const rawBody = await request.text();
    const topic = request.headers.get('x-wc-webhook-topic') || '';
    const signature = request.headers.get('x-wc-webhook-signature');
    const webhookSecret = process.env.WOOCOMMERCE_WEBHOOK_SECRET || '';

    // WooCommerce sends a form-encoded ping (`webhook_id=...`) on initial webhook save
    if (rawBody.startsWith('webhook_id=')) {
      return NextResponse.json({ ok: true, ping: true });
    }

    if (process.env.NODE_ENV === 'production' && !webhookSecret) {
      return NextResponse.json(
        { error: 'WOOCOMMERCE_WEBHOOK_SECRET is not configured on the server.' },
        { status: 503 }
      );
    }

    if (!verifyWooSignature(rawBody, signature, webhookSecret)) {
      return NextResponse.json({ error: 'Invalid webhook signature.' }, { status: 401 });
    }

    let payload: { slug?: string; id?: number } = {};
    try {
      payload = JSON.parse(rawBody || '{}');
    } catch {
      payload = {};
    }

    // Revalidate affected routes immediately
    if (topic.startsWith('product.')) {
      revalidatePath('/', 'layout');
      revalidatePath('/shop');
      revalidatePath('/sitemap.xml');
      if (payload.slug) {
        revalidatePath(`/product/${payload.slug}`);
      }
    } else if (topic.startsWith('coupon.')) {
      revalidatePath('/cart');
      revalidatePath('/checkout');
    } else if (topic.startsWith('order.')) {
      revalidatePath('/account');
      revalidatePath('/track-order');
    } else {
      revalidatePath('/', 'layout');
      revalidatePath('/shop');
      revalidatePath('/sitemap.xml');
    }

    return NextResponse.json({
      ok: true,
      topic: topic || 'unknown',
      revalidatedAt: new Date().toISOString(),
    });
  } catch (error: unknown) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Webhook processing failed' },
      { status: 500 }
    );
  }
}
