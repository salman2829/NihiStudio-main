import { CartItem, AppliedCoupon } from './types';

const WOOCOMMERCE_API_URL = (
  process.env.WOOCOMMERCE_API_URL ||
  process.env.NEXT_PUBLIC_WOOCOMMERCE_API_URL ||
  ''
).replace(/\/+$/, '');
const WOOCOMMERCE_CONSUMER_KEY = process.env.WOOCOMMERCE_CONSUMER_KEY || '';
const WOOCOMMERCE_CONSUMER_SECRET = process.env.WOOCOMMERCE_CONSUMER_SECRET || '';

export interface WooCouponRaw {
  id: number;
  code: string;
  amount: string;
  status: string;
  discount_type: 'percent' | 'fixed_cart' | 'fixed_product' | string;
  description?: string;
  date_expires?: string | null;
  date_expires_gmt?: string | null;
  usage_count: number;
  usage_limit: number | null;
  usage_limit_per_user: number | null;
  individual_use?: boolean;
  product_ids?: number[];
  excluded_product_ids?: number[];
  product_categories?: number[];
  excluded_product_categories?: number[];
  exclude_sale_items?: boolean;
  minimum_amount?: string;
  maximum_amount?: string;
  email_restrictions?: string[];
  used_by?: Array<string | number>;
  free_shipping?: boolean;
}

export interface CouponValidationResult {
  valid: boolean;
  coupon?: AppliedCoupon;
  error?: string;
}

export interface PublicCoupon {
  code: string;
  description: string;
  discount_type: string;
  amount: number;
  minimum_amount: number | null;
  date_expires: string | null;
}

function getAuthHeader(): string {
  return (
    'Basic ' +
    Buffer.from(`${WOOCOMMERCE_CONSUMER_KEY}:${WOOCOMMERCE_CONSUMER_SECRET}`).toString('base64')
  );
}

function parseWooGmtDate(dateStr?: string | null): number | null {
  if (!dateStr) return null;
  const trimmed = dateStr.trim();
  if (!trimmed) return null;
  const hasZone = /([zZ]|[+-]\d{2}:?\d{2})$/.test(trimmed);
  const parsed = Date.parse(hasZone ? trimmed : `${trimmed}Z`);
  return Number.isNaN(parsed) ? null : parsed;
}

function isCouponExpired(raw: WooCouponRaw): boolean {
  const gmtMs = parseWooGmtDate(raw.date_expires_gmt);
  if (gmtMs !== null) {
    return Date.now() > gmtMs;
  }
  const localMs = parseWooGmtDate(raw.date_expires);
  if (localMs !== null) {
    return Date.now() > localMs;
  }
  return false;
}

function matchesWildcardEmail(pattern: string, email: string): boolean {
  const escaped = pattern
    .trim()
    .toLowerCase()
    .replace(/[.+?^${}()|[\]\\]/g, '\\$&')
    .replace(/\*/g, '.*');
  return new RegExp(`^${escaped}$`, 'i').test(email.trim());
}

function extractNumericProductId(productId: string): number | null {
  const digits = String(productId || '').replace(/\D/g, '');
  if (!digits) return null;
  const parsed = parseInt(digits, 10);
  return Number.isNaN(parsed) ? null : parsed;
}

/**
 * Fetch coupons from WooCommerce REST API
 */
export async function fetchWooCoupons(codeFilter?: string): Promise<WooCouponRaw[]> {
  if (!WOOCOMMERCE_API_URL || !WOOCOMMERCE_CONSUMER_KEY || !WOOCOMMERCE_CONSUMER_SECRET) {
    return [];
  }

  const params = new URLSearchParams({ per_page: '50' });
  if (codeFilter && codeFilter.trim()) {
    params.set('code', codeFilter.trim());
  }

  const url = `${WOOCOMMERCE_API_URL.replace(/\/+$/, '')}/wp-json/wc/v3/coupons?${params.toString()}&consumer_key=${encodeURIComponent(
    WOOCOMMERCE_CONSUMER_KEY
  )}&consumer_secret=${encodeURIComponent(WOOCOMMERCE_CONSUMER_SECRET)}`;

  const res = await fetch(url, {
    headers: {
      Authorization: getAuthHeader(),
      'Content-Type': 'application/json',
    },
    cache: 'no-store',
  });

  if (!res.ok) {
    throw new Error(`WooCommerce coupon API returned HTTP ${res.status}`);
  }

  const data = await res.json();
  return Array.isArray(data) ? data : [];
}

/**
 * Validate a coupon code in real time against WooCommerce REST API rules
 */
export async function validateWooCoupon(params: {
  code: string;
  items: CartItem[];
  currency?: 'INR' | 'USD';
  userEmail?: string | null;
  userId?: string | number | null;
}): Promise<CouponValidationResult> {
  const cleanCode = (params.code || '').trim();
  if (!cleanCode) {
    return { valid: false, error: 'Please enter a coupon code.' };
  }

  if (!Array.isArray(params.items) || params.items.length === 0) {
    return { valid: false, error: 'Add items to your cart before applying a coupon.' };
  }

  let coupons: WooCouponRaw[];
  try {
    coupons = await fetchWooCoupons(cleanCode);
  } catch (err) {
    console.error('[WooCoupon] Fetch error:', err);
    return {
      valid: false,
      error: 'Unable to verify coupon right now. Please try again in a moment.',
    };
  }

  const matched = coupons.find(
    (c) => c.code && c.code.trim().toLowerCase() === cleanCode.toLowerCase()
  );

  if (!matched || matched.status !== 'publish') {
    return {
      valid: false,
      error: `Coupon "${cleanCode.toUpperCase()}" is invalid or no longer active.`,
    };
  }

  // 1. Expiration check
  if (isCouponExpired(matched)) {
    const expLabel = matched.date_expires
      ? new Date(matched.date_expires).toLocaleDateString('en-IN', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        })
      : '';
    return {
      valid: false,
      error: expLabel
        ? `Coupon "${matched.code.toUpperCase()}" expired on ${expLabel}.`
        : `Coupon "${matched.code.toUpperCase()}" has expired.`,
    };
  }

  // 2. Global usage limit check
  if (
    typeof matched.usage_limit === 'number' &&
    matched.usage_limit > 0 &&
    (matched.usage_count || 0) >= matched.usage_limit
  ) {
    return {
      valid: false,
      error: `Coupon "${matched.code.toUpperCase()}" has reached its usage limit.`,
    };
  }

  // 3. Per-user usage limit check
  if (
    typeof matched.usage_limit_per_user === 'number' &&
    matched.usage_limit_per_user > 0 &&
    Array.isArray(matched.used_by) &&
    (params.userEmail || params.userId !== undefined)
  ) {
    const normalizedEmail = (params.userEmail || '').trim().toLowerCase();
    const userIdStr = params.userId !== undefined && params.userId !== null ? String(params.userId) : '';
    const timesUsed = matched.used_by.filter((entry) => {
      const s = String(entry).trim().toLowerCase();
      return (normalizedEmail && s === normalizedEmail) || (userIdStr && s === userIdStr);
    }).length;
    if (timesUsed >= matched.usage_limit_per_user) {
      return {
        valid: false,
        error: 'You have already reached the usage limit for this coupon.',
      };
    }
  }

  // 4. Email restriction check
  if (Array.isArray(matched.email_restrictions) && matched.email_restrictions.length > 0) {
    const email = (params.userEmail || '').trim();
    if (!email || !matched.email_restrictions.some((pat) => matchesWildcardEmail(pat, email))) {
      return {
        valid: false,
        error: 'This coupon is only valid for eligible customer email addresses.',
      };
    }
  }

  // Compute cart subtotals in INR (canonical WooCommerce pricing unit) and USD
  const cartSubtotalINR = params.items.reduce((acc, item) => {
    const giftCost = item.giftWrap ? 199 : 0;
    return acc + (item.priceINR + giftCost) * item.quantity;
  }, 0);

  const cartSubtotalUSD = params.items.reduce((acc, item) => {
    const giftCost = item.giftWrap ? 3 : 0;
    return acc + (item.priceUSD + giftCost) * item.quantity;
  }, 0);

  // 5. Minimum / Maximum spend checks
  const minAmount = parseFloat(matched.minimum_amount || '0') || 0;
  if (minAmount > 0 && cartSubtotalINR < minAmount) {
    const formattedMin =
      params.currency === 'USD'
        ? `$${Math.max(1, Math.round(minAmount / 80))}`
        : `₹${Math.round(minAmount).toLocaleString('en-IN')}`;
    return {
      valid: false,
      error: `Minimum spend of ${formattedMin} is required to apply "${matched.code.toUpperCase()}".`,
    };
  }

  const maxAmount = parseFloat(matched.maximum_amount || '0') || 0;
  if (maxAmount > 0 && cartSubtotalINR > maxAmount) {
    const formattedMax =
      params.currency === 'USD'
        ? `$${Math.max(1, Math.round(maxAmount / 80))}`
        : `₹${Math.round(maxAmount).toLocaleString('en-IN')}`;
    return {
      valid: false,
      error: `This coupon is valid only on orders up to ${formattedMax}.`,
    };
  }

  // 6. Product inclusion / exclusion checks
  const allowedIds = Array.isArray(matched.product_ids) ? matched.product_ids : [];
  const excludedIds = Array.isArray(matched.excluded_product_ids) ? matched.excluded_product_ids : [];

  const eligibleItems = params.items.filter((item) => {
    const numId = extractNumericProductId(item.productId);
    if (allowedIds.length > 0 && (numId === null || !allowedIds.includes(numId))) {
      return false;
    }
    if (excludedIds.length > 0 && numId !== null && excludedIds.includes(numId)) {
      return false;
    }
    return true;
  });

  if (eligibleItems.length === 0) {
    return {
      valid: false,
      error: `Coupon "${matched.code.toUpperCase()}" does not apply to the items in your cart.`,
    };
  }

  const eligibleSubtotalINR = eligibleItems.reduce(
    (acc, item) => acc + item.priceINR * item.quantity,
    0
  );
  const eligibleSubtotalUSD = eligibleItems.reduce(
    (acc, item) => acc + item.priceUSD * item.quantity,
    0
  );

  // 7. Discount amount calculation
  const rawAmount = parseFloat(matched.amount || '0') || 0;
  let discountINR = 0;
  let discountUSD = 0;

  if (matched.discount_type === 'percent') {
    discountINR = Math.round((eligibleSubtotalINR * rawAmount) / 100);
    discountUSD = Math.round((eligibleSubtotalUSD * rawAmount) / 100);
  } else if (matched.discount_type === 'fixed_product') {
    discountINR = eligibleItems.reduce(
      (acc, item) => acc + Math.min(item.priceINR, Math.round(rawAmount)) * item.quantity,
      0
    );
    const fixedUSDPerUnit = Math.max(1, Math.round(rawAmount / 80));
    discountUSD = eligibleItems.reduce(
      (acc, item) => acc + Math.min(item.priceUSD, fixedUSDPerUnit) * item.quantity,
      0
    );
  } else {
    // fixed_cart or other flat discount
    discountINR = Math.min(eligibleSubtotalINR, Math.round(rawAmount));
    discountUSD = Math.min(eligibleSubtotalUSD, Math.max(1, Math.round(rawAmount / 80)));
  }

  discountINR = Math.max(0, Math.min(cartSubtotalINR, discountINR));
  discountUSD = Math.max(0, Math.min(cartSubtotalUSD, discountUSD));

  return {
    valid: true,
    coupon: {
      id: matched.id,
      code: matched.code.toUpperCase(),
      discountType: matched.discount_type,
      amount: rawAmount,
      description: matched.description?.trim() || undefined,
      discountINR,
      discountUSD,
      freeShipping: Boolean(matched.free_shipping),
      minimumAmountINR: minAmount > 0 ? minAmount : undefined,
      maximumAmountINR: maxAmount > 0 ? maxAmount : undefined,
      dateExpires: matched.date_expires || null,
    },
  };
}

function formatCouponDescription(raw: WooCouponRaw): string {
  const custom = raw.description?.trim();
  const amount = parseFloat(raw.amount || '0') || 0;
  let base = '';

  if (custom) {
    base = custom;
  } else if (raw.discount_type === 'percent' && amount > 0) {
    base = `${amount}% off your order`;
  } else if (raw.discount_type === 'fixed_product' && amount > 0) {
    base = `₹${Math.round(amount).toLocaleString('en-IN')} off per eligible item`;
  } else if (amount > 0) {
    base = `₹${Math.round(amount).toLocaleString('en-IN')} off your order`;
  } else if (raw.free_shipping) {
    base = 'Free express shipping on your order';
  } else {
    base = 'Special offer at checkout';
  }

  if (raw.free_shipping && !base.toLowerCase().includes('free shipping')) {
    return `${base} + Free shipping`;
  }
  return base;
}

/**
 * Fetch only active, non-expired, usage-available, non-restricted public coupons
 * Expose strictly safe display fields — never internal admin metadata.
 */
export async function getActivePublicWooCoupons(): Promise<PublicCoupon[]> {
  try {
    const coupons = await fetchWooCoupons();
    return coupons
      .filter((c) => {
        if (!c || !c.code || c.status !== 'publish') return false;
        if (isCouponExpired(c)) return false;
        if (
          typeof c.usage_limit === 'number' &&
          c.usage_limit > 0 &&
          (c.usage_count || 0) >= c.usage_limit
        ) {
          return false;
        }
        // Do not publicly list private email-restricted coupons
        if (Array.isArray(c.email_restrictions) && c.email_restrictions.length > 0) {
          return false;
        }
        return true;
      })
      .map((c): PublicCoupon => {
        const minAmt = parseFloat(c.minimum_amount || '0') || 0;
        const amt = parseFloat(c.amount || '0') || 0;
        return {
          code: c.code.trim().toUpperCase(),
          description: formatCouponDescription(c),
          discount_type: c.discount_type,
          amount: amt,
          minimum_amount: minAmt > 0 ? minAmt : null,
          date_expires: c.date_expires || null,
        };
      });
  } catch (err) {
    console.error('[WooCoupon] Available coupons fetch error:', err);
    return [];
  }
}

/**
 * Find the latest active, unexpired WooCommerce coupon for dynamic promo popup sync
 */
export async function getActiveWooPromoCoupon(preferredCode?: string): Promise<WooCouponRaw | null> {
  try {
    const coupons = await fetchWooCoupons(preferredCode);
    const active = coupons.filter(
      (c) =>
        c.status === 'publish' &&
        !isCouponExpired(c) &&
        !(typeof c.usage_limit === 'number' && c.usage_limit > 0 && (c.usage_count || 0) >= c.usage_limit)
    );
    if (active.length === 0) return null;
    if (preferredCode) {
      const exact = active.find(
        (c) => c.code.trim().toLowerCase() === preferredCode.trim().toLowerCase()
      );
      if (exact) return exact;
    }
    return active[0];
  } catch {
    return null;
  }
}
