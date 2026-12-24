import { SITE_CONFIG } from '@/config/site';

const WOOCOMMERCE_API_URL = (
  process.env.WOOCOMMERCE_API_URL ||
  process.env.NEXT_PUBLIC_WOOCOMMERCE_API_URL ||
  ''
).replace(/\/+$/, '');
const WOOCOMMERCE_CONSUMER_KEY = process.env.WOOCOMMERCE_CONSUMER_KEY || '';
const WOOCOMMERCE_CONSUMER_SECRET = process.env.WOOCOMMERCE_CONSUMER_SECRET || '';

export interface CountryShippingRule {
  source: 'woocommerce' | 'default';
  flatRate: number;
  freeThreshold: number | null;
  label: string;
}

export interface LiveStoreSettings {
  source: 'woocommerce' | 'mixed' | 'default';
  currencyCode: string;
  shipping: {
    IN: CountryShippingRule;
    US: CountryShippingRule;
    giftWrapINR: number;
    giftWrapUSD: number;
  };
  tax: {
    enabled: boolean;
    pricesIncludeTax: boolean;
    inRatePercent: number;
    usRatePercent: number;
    label: string;
  };
  fetchedAt: string;
}

function getAuthHeader(): string {
  return 'Basic ' + Buffer.from(`${WOOCOMMERCE_CONSUMER_KEY}:${WOOCOMMERCE_CONSUMER_SECRET}`).toString('base64');
}

function buildWcUrl(path: string): string {
  return `${WOOCOMMERCE_API_URL}${path}?consumer_key=${encodeURIComponent(
    WOOCOMMERCE_CONSUMER_KEY
  )}&consumer_secret=${encodeURIComponent(WOOCOMMERCE_CONSUMER_SECRET)}`;
}

interface WooShippingMethodRaw {
  enabled?: boolean;
  method_id?: string;
  title?: string;
  settings?: {
    cost?: { value?: string | number };
    requires?: { value?: string };
    min_amount?: { value?: string | number };
  };
}

interface WooSettingRaw {
  id?: string;
  value?: unknown;
}

interface WooTaxRowRaw {
  country?: string;
  rate?: string | number;
  name?: string;
}

interface WooZoneLocationRaw {
  code?: string;
}

function extractZoneShippingRule(
  methods: WooShippingMethodRaw[],
  fallbackFlat: number,
  fallbackThreshold: number
): CountryShippingRule {
  const enabled = (Array.isArray(methods) ? methods : []).filter((m) => m && m.enabled);
  const flatMethod = enabled.find((m) => m.method_id === 'flat_rate');
  const freeMethod = enabled.find((m) => m.method_id === 'free_shipping');

  if (!flatMethod && !freeMethod) {
    return {
      source: 'default',
      flatRate: fallbackFlat,
      freeThreshold: fallbackThreshold,
      label: 'Express Insured Shipping',
    };
  }

  const rawCost = parseFloat(String(flatMethod?.settings?.cost?.value || '0'));
  const flatRate = !Number.isNaN(rawCost) && rawCost >= 0 ? rawCost : fallbackFlat;

  let freeThreshold: number | null = null;
  if (freeMethod) {
    const reqType = String(freeMethod.settings?.requires?.value || '');
    const minAmt = parseFloat(String(freeMethod.settings?.min_amount?.value || '0'));
    if (reqType === '' || reqType === 'either') {
      freeThreshold = !Number.isNaN(minAmt) && minAmt > 0 ? minAmt : 0;
    } else if (reqType.includes('min_amount') && !Number.isNaN(minAmt)) {
      freeThreshold = minAmt;
    }
  }

  return {
    source: 'woocommerce',
    flatRate,
    freeThreshold,
    label: flatMethod?.title || freeMethod?.title || 'Express Insured Shipping',
  };
}

export async function getLiveStoreSettings(): Promise<LiveStoreSettings> {
  const defaultSettings: LiveStoreSettings = {
    source: 'default',
    currencyCode: 'INR',
    shipping: {
      IN: {
        source: 'default',
        flatRate: SITE_CONFIG.shipping.flatRateINR,
        freeThreshold: SITE_CONFIG.shipping.freeThresholdINR,
        label: 'Express Insured Shipping',
      },
      US: {
        source: 'default',
        flatRate: SITE_CONFIG.shipping.flatRateUSD,
        freeThreshold: SITE_CONFIG.shipping.freeThresholdUSD,
        label: 'International Express Shipping',
      },
      giftWrapINR: SITE_CONFIG.shipping.giftWrapINR,
      giftWrapUSD: SITE_CONFIG.shipping.giftWrapUSD,
    },
    tax: {
      enabled: false,
      pricesIncludeTax: true,
      inRatePercent: SITE_CONFIG.shipping.gstRatePercent,
      usRatePercent: 0,
      label: 'GST',
    },
    fetchedAt: new Date().toISOString(),
  };

  if (!WOOCOMMERCE_API_URL || !WOOCOMMERCE_CONSUMER_KEY || !WOOCOMMERCE_CONSUMER_SECRET) {
    return defaultSettings;
  }

  try {
    const headers = { Authorization: getAuthHeader(), 'Content-Type': 'application/json' };
    const [zonesRes, taxesRes, taxSettingsRes, generalSettingsRes] = await Promise.all([
      fetch(buildWcUrl('/wp-json/wc/v3/shipping/zones'), { headers, cache: 'no-store', signal: AbortSignal.timeout(6000) }).catch(() => null),
      fetch(buildWcUrl('/wp-json/wc/v3/taxes'), { headers, cache: 'no-store', signal: AbortSignal.timeout(6000) }).catch(() => null),
      fetch(buildWcUrl('/wp-json/wc/v3/settings/tax'), { headers, cache: 'no-store', signal: AbortSignal.timeout(6000) }).catch(() => null),
      fetch(buildWcUrl('/wp-json/wc/v3/settings/general'), { headers, cache: 'no-store', signal: AbortSignal.timeout(6000) }).catch(() => null),
    ]);

    let currencyCode = defaultSettings.currencyCode;
    let calcTaxes = false;
    let pricesIncludeTax = true;
    let inTaxRate = defaultSettings.tax.inRatePercent;
    let usTaxRate = defaultSettings.tax.usRatePercent;
    let taxLabel = 'GST';
    let anyLiveShipping = false;
    let anyLiveTax = false;

    if (generalSettingsRes?.ok) {
      const general = (await generalSettingsRes.json()) as unknown;
      if (Array.isArray(general)) {
        const list = general as WooSettingRaw[];
        const curr = list.find((s) => s.id === 'woocommerce_currency')?.value;
        if (typeof curr === 'string' && curr) currencyCode = curr;
        const taxToggle = list.find((s) => s.id === 'woocommerce_calc_taxes')?.value;
        if (taxToggle === 'yes') {
          calcTaxes = true;
          anyLiveTax = true;
        }
      }
    }

    if (taxSettingsRes?.ok) {
      const taxSettings = (await taxSettingsRes.json()) as unknown;
      if (Array.isArray(taxSettings)) {
        const pit = (taxSettings as WooSettingRaw[]).find((s) => s.id === 'woocommerce_prices_include_tax')?.value;
        if (pit === 'yes' || pit === 'no') {
          pricesIncludeTax = pit === 'yes';
        }
      }
    }

    if (taxesRes?.ok && calcTaxes) {
      const taxes = (await taxesRes.json()) as unknown;
      if (Array.isArray(taxes) && taxes.length > 0) {
        const rows = taxes as WooTaxRowRaw[];
        anyLiveTax = true;
        const inRow = rows.find((t) => t.country === 'IN') || rows.find((t) => !t.country);
        const usRow = rows.find((t) => t.country === 'US') || rows.find((t) => !t.country);
        if (inRow) {
          inTaxRate = parseFloat(String(inRow.rate || '0')) || 0;
          taxLabel = inRow.name || 'Tax';
        }
        if (usRow) {
          usTaxRate = parseFloat(String(usRow.rate || '0')) || 0;
        }
      }
    }

    let inRule = defaultSettings.shipping.IN;
    let usRule = defaultSettings.shipping.US;

    if (zonesRes?.ok) {
      const zones = await zonesRes.json();
      if (Array.isArray(zones)) {
        let restOfWorldMethods: WooShippingMethodRaw[] = [];
        for (const zone of zones) {
          const [locRes, methRes] = await Promise.all([
            zone.id === 0
              ? Promise.resolve(null)
              : fetch(buildWcUrl(`/wp-json/wc/v3/shipping/zones/${zone.id}/locations`), {
                  headers,
                  cache: 'no-store',
                  signal: AbortSignal.timeout(5000),
                }).catch(() => null),
            fetch(buildWcUrl(`/wp-json/wc/v3/shipping/zones/${zone.id}/methods`), {
              headers,
              cache: 'no-store',
              signal: AbortSignal.timeout(5000),
            }).catch(() => null),
          ]);

          const methodsRaw = methRes?.ok ? await methRes.json().catch(() => []) : [];
          const methods: WooShippingMethodRaw[] = Array.isArray(methodsRaw) ? (methodsRaw as WooShippingMethodRaw[]) : [];
          if (zone.id === 0) {
            restOfWorldMethods = methods;
            continue;
          }
          const locationsRaw = locRes?.ok ? await locRes.json().catch(() => []) : [];
          const locations: WooZoneLocationRaw[] = Array.isArray(locationsRaw) ? (locationsRaw as WooZoneLocationRaw[]) : [];
          const hasIN = locations.some((l) => String(l.code || '').toUpperCase().startsWith('IN'));
          const hasUS = locations.some((l) => String(l.code || '').toUpperCase().startsWith('US'));

          if (hasIN) {
            const rule = extractZoneShippingRule(methods, SITE_CONFIG.shipping.flatRateINR, SITE_CONFIG.shipping.freeThresholdINR);
            if (rule.source === 'woocommerce') {
              inRule = rule;
              anyLiveShipping = true;
            }
          }
          if (hasUS) {
            const rule = extractZoneShippingRule(methods, SITE_CONFIG.shipping.flatRateUSD, SITE_CONFIG.shipping.freeThresholdUSD);
            if (rule.source === 'woocommerce') {
              usRule = rule;
              anyLiveShipping = true;
            }
          }
        }

        if (inRule.source === 'default' && restOfWorldMethods.length > 0) {
          const fallbackRule = extractZoneShippingRule(
            restOfWorldMethods,
            SITE_CONFIG.shipping.flatRateINR,
            SITE_CONFIG.shipping.freeThresholdINR
          );
          if (fallbackRule.source === 'woocommerce') {
            inRule = fallbackRule;
            anyLiveShipping = true;
          }
        }
        if (usRule.source === 'default' && restOfWorldMethods.length > 0) {
          const fallbackRule = extractZoneShippingRule(
            restOfWorldMethods,
            SITE_CONFIG.shipping.flatRateUSD,
            SITE_CONFIG.shipping.freeThresholdUSD
          );
          if (fallbackRule.source === 'woocommerce') {
            usRule = fallbackRule;
            anyLiveShipping = true;
          }
        }
      }
    }

    return {
      source: anyLiveShipping && anyLiveTax ? 'woocommerce' : anyLiveShipping || anyLiveTax ? 'mixed' : 'default',
      currencyCode,
      shipping: {
        IN: inRule,
        US: usRule,
        giftWrapINR: SITE_CONFIG.shipping.giftWrapINR,
        giftWrapUSD: SITE_CONFIG.shipping.giftWrapUSD,
      },
      tax: {
        enabled: calcTaxes,
        pricesIncludeTax,
        inRatePercent: inTaxRate,
        usRatePercent: usTaxRate,
        label: taxLabel,
      },
      fetchedAt: new Date().toISOString(),
    };
  } catch {
    return defaultSettings;
  }
}
