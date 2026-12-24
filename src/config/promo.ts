/**
 * Welcome Flashcard / Promo Popup Configuration
 * ---------------------------------------------
 * Edit this single file to customize or disable the welcome promo popup.
 *
 * - Set `enabled: false` to turn off the popup site-wide.
 * - Set `autoFetchLatestWooCoupon: true` to automatically display your active
 *   WooCommerce coupon code & offer message (falls back to the values below if
 *   no live WooCommerce coupon is found).
 * - Set `autoFetchLatestWooCoupon: false` to always show the exact static
 *   `couponCode` and `offerMessage` configured below.
 */

export interface WelcomePromoConfig {
  enabled: boolean;
  autoFetchLatestWooCoupon: boolean;
  delayMs: number;
  cooldownHours: number;
  badgeText: string;
  headline: string;
  offerMessage: string;
  discountHighlight: string;
  couponCode: string;
  ctaText: string;
  ctaHref: string;
  footnote: string;
}

export const WELCOME_PROMO_CONFIG: WelcomePromoConfig = {
  enabled: true,
  autoFetchLatestWooCoupon: true,
  delayMs: 1800,
  cooldownHours: 24,
  badgeText: 'Exclusive Welcome Privilege',
  headline: 'Welcome to Nihi Studio',
  offerMessage: 'Enjoy a special discount on your first Nihi Studio jewelry order.',
  discountHighlight: 'Special Offer',
  couponCode: 'FIRSTNIHI',
  ctaText: 'Shop Now',
  ctaHref: '/shop',
  footnote: 'Apply this code in your Cart or Checkout. 7-day returns available on eligible orders.',
};
