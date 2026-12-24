import { NextResponse } from 'next/server';
import { WELCOME_PROMO_CONFIG } from '@/config/promo';
import { getActiveWooPromoCoupon } from '@/lib/woocommerce-coupons';

export const dynamic = 'force-dynamic';

export async function GET() {
  if (!WELCOME_PROMO_CONFIG.enabled) {
    return NextResponse.json({ enabled: false });
  }

  let couponCode = WELCOME_PROMO_CONFIG.couponCode;
  let discountHighlight = WELCOME_PROMO_CONFIG.discountHighlight;
  let offerMessage = WELCOME_PROMO_CONFIG.offerMessage;
  let footnote = WELCOME_PROMO_CONFIG.footnote;

  if (WELCOME_PROMO_CONFIG.autoFetchLatestWooCoupon) {
    const liveCoupon = await getActiveWooPromoCoupon();
    if (liveCoupon) {
      couponCode = liveCoupon.code.toUpperCase();
      const rawAmount = parseFloat(liveCoupon.amount || '0') || 0;
      if (liveCoupon.discount_type === 'percent' && rawAmount > 0) {
        discountHighlight = `Flat ${rawAmount}% OFF`;
      } else if (rawAmount > 0) {
        discountHighlight = `₹${Math.round(rawAmount).toLocaleString('en-IN')} OFF`;
      }
      if (liveCoupon.description && liveCoupon.description.trim()) {
        offerMessage = `${liveCoupon.description.trim()} — use this code at checkout on your fine jewelry order.`;
      } else if (rawAmount > 0) {
        offerMessage = `Enjoy ${discountHighlight} on your Nihi Studio order with this exclusive code.`;
      }

      const minAmount = parseFloat(liveCoupon.minimum_amount || '0') || 0;
      if (minAmount > 0) {
        footnote = `Valid on orders above ₹${Math.round(minAmount).toLocaleString('en-IN')}. Apply at Cart or Checkout.`;
      }
    }
  }

  return NextResponse.json(
    {
      enabled: true,
      delayMs: WELCOME_PROMO_CONFIG.delayMs,
      cooldownHours: WELCOME_PROMO_CONFIG.cooldownHours,
      badgeText: WELCOME_PROMO_CONFIG.badgeText,
      headline: WELCOME_PROMO_CONFIG.headline,
      offerMessage,
      discountHighlight,
      couponCode,
      ctaText: WELCOME_PROMO_CONFIG.ctaText,
      ctaHref: WELCOME_PROMO_CONFIG.ctaHref,
      footnote,
    },
    { headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0' } }
  );
}
