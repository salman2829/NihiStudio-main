import fs from 'fs';
import path from 'path';
import { NextResponse } from 'next/server';
import { WELCOME_PROMO_CONFIG } from '@/config/promo';
import { getActiveWooPromoCoupon } from '@/lib/woocommerce-coupons';
import { sendNewsletterWelcomeEmail } from '@/lib/email';
import { findWooCustomerByEmail } from '@/lib/woocommerce-auth';

export const dynamic = 'force-dynamic';

const SUBSCRIBERS_FILE = path.join(process.cwd(), '.newsletter_subscribers.json');

const WOOCOMMERCE_API_URL = (
  process.env.WOOCOMMERCE_API_URL ||
  process.env.NEXT_PUBLIC_WOOCOMMERCE_API_URL ||
  ''
).replace(/\/+$/, '');
const WOOCOMMERCE_CONSUMER_KEY = process.env.WOOCOMMERCE_CONSUMER_KEY || '';
const WOOCOMMERCE_CONSUMER_SECRET = process.env.WOOCOMMERCE_CONSUMER_SECRET || '';

function getAuthHeader(): string {
  return (
    'Basic ' +
    Buffer.from(`${WOOCOMMERCE_CONSUMER_KEY}:${WOOCOMMERCE_CONSUMER_SECRET}`).toString('base64')
  );
}

function saveSubscriberLocally(email: string): void {
  try {
    let list: Array<{ email: string; subscribedAt: string }> = [];
    if (fs.existsSync(SUBSCRIBERS_FILE)) {
      const raw = JSON.parse(fs.readFileSync(SUBSCRIBERS_FILE, 'utf8'));
      if (Array.isArray(raw)) list = raw;
    }
    if (!list.some((entry) => entry.email.toLowerCase() === email.toLowerCase())) {
      list.push({ email, subscribedAt: new Date().toISOString() });
      fs.writeFileSync(SUBSCRIBERS_FILE, JSON.stringify(list, null, 2), 'utf8');
    }
  } catch {
    // Ignore read-only filesystem errors on serverless deployments
  }
}

async function tagWooCustomerIfExists(email: string): Promise<boolean> {
  if (!WOOCOMMERCE_API_URL || !WOOCOMMERCE_CONSUMER_KEY || !WOOCOMMERCE_CONSUMER_SECRET) {
    return false;
  }
  try {
    const existing = await findWooCustomerByEmail(email);
    if (!existing || typeof existing.id !== 'number') return false;

    const res = await fetch(`${WOOCOMMERCE_API_URL}/wp-json/wc/v3/customers/${existing.id}`, {
      method: 'PUT',
      headers: {
        Authorization: getAuthHeader(),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        meta_data: [
          { key: '_nihi_newsletter_subscribed', value: 'yes' },
          { key: '_nihi_newsletter_subscribed_at', value: new Date().toISOString() },
        ],
      }),
      signal: AbortSignal.timeout(6000),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const email = String(body?.email || '').trim().toLowerCase();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: 'Please enter a valid email address.' },
        { status: 400 }
      );
    }

    // 1. Resolve active WooCommerce coupon (falls back to config default)
    let couponCode = WELCOME_PROMO_CONFIG.couponCode;
    let offerText = '10% off your first order';
    const liveCoupon = await getActiveWooPromoCoupon();
    if (liveCoupon && liveCoupon.code) {
      couponCode = liveCoupon.code.trim().toUpperCase();
      const rawAmount = parseFloat(liveCoupon.amount || '0') || 0;
      if (liveCoupon.description?.trim()) {
        offerText = liveCoupon.description.trim();
      } else if (liveCoupon.discount_type === 'percent' && rawAmount > 0) {
        offerText = `${rawAmount}% off your order`;
      } else if (rawAmount > 0) {
        offerText = `₹${Math.round(rawAmount).toLocaleString('en-IN')} off your order`;
      }
    }

    // 2. Persist subscriber (WooCommerce customer meta if account exists + local JSON backup)
    await Promise.all([tagWooCustomerIfExists(email), Promise.resolve(saveSubscriberLocally(email))]);

    // 3. Dispatch real welcome email via Hostinger SMTP
    const emailResult = await sendNewsletterWelcomeEmail({
      toEmail: email,
      couponCode,
      offerText,
    });

    if (!emailResult.success) {
      const missingSmtp = emailResult.message?.includes('not configured');
      return NextResponse.json(
        {
          error: missingSmtp
            ? `Email delivery is not configured on the server yet. Please use code ${couponCode} at checkout or reach us at care@nihistudio.com.`
            : `We couldn't send the welcome email right now. Please try again in a moment or use code ${couponCode} at checkout.`,
          couponCode,
        },
        { status: missingSmtp ? 503 : 502 }
      );
    }

    return NextResponse.json({
      success: true,
      emailSent: true,
      couponCode,
      message: `Subscribed! Check your inbox for your welcome code (${couponCode}).`,
    });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Subscription failed. Please try again.' },
      { status: 500 }
    );
  }
}
