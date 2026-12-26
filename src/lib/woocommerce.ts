import { Product, ProductVariant, Review, CartItem } from './types';

const WOOCOMMERCE_API_URL = (
  process.env.WOOCOMMERCE_API_URL ||
  process.env.NEXT_PUBLIC_WOOCOMMERCE_API_URL ||
  ''
).replace(/\/+$/, '');
const WOOCOMMERCE_CONSUMER_KEY = process.env.WOOCOMMERCE_CONSUMER_KEY || '';
const WOOCOMMERCE_CONSUMER_SECRET = process.env.WOOCOMMERCE_CONSUMER_SECRET || '';

const FALLBACK_JEWELRY_IMAGE =
  'https://images.unsplash.com/photo-1605100804763-247f67b3557e?q=80&w=1000&auto=format&fit=crop';

export interface StoreCategory {
  id: string;
  name: string;
  slug: string;
  image: string;
  itemCount: number;
  menuOrder: number;
  description: string;
}

export interface LiveStockCheckResult {
  ok: boolean;
  issues: Array<{
    productId: string;
    productName: string;
    reason: string;
    availableQuantity?: number | null;
  }>;
}

function getAuthHeader(): string {
  return 'Basic ' + Buffer.from(`${WOOCOMMERCE_CONSUMER_KEY}:${WOOCOMMERCE_CONSUMER_SECRET}`).toString('base64');
}

function buildWcUrl(path: string, query: Record<string, string | number | boolean> = {}): string {
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(query)) {
    params.set(k, String(v));
  }
  params.set('consumer_key', WOOCOMMERCE_CONSUMER_KEY);
  params.set('consumer_secret', WOOCOMMERCE_CONSUMER_SECRET);
  return `${WOOCOMMERCE_API_URL}${path}?${params.toString()}`;
}

export function isWooCommerceConfigured(): boolean {
  return Boolean(WOOCOMMERCE_API_URL && WOOCOMMERCE_CONSUMER_KEY && WOOCOMMERCE_CONSUMER_SECRET);
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#0*39;|&apos;/gi, "'")
    .replace(/&nbsp;/gi, ' ')
    .replace(/&#x([0-9a-f]+);/gi, (_, hex: string) => {
      const code = parseInt(hex, 16);
      return Number.isNaN(code) ? _ : String.fromCodePoint(code);
    })
    .replace(/&#([0-9]+);/g, (_, dec: string) => {
      const code = parseInt(dec, 10);
      return Number.isNaN(code) ? _ : String.fromCodePoint(code);
    });
}

function stripHtml(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return decodeHtmlEntities(raw.replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();
}

function colorHexFromName(name: string): string {
  const n = name.toLowerCase();
  if (n.includes('rose')) return '#E9708A';
  if (n.includes('gold') || n.includes('yellow')) return '#D4AF37';
  if (n.includes('black') || n.includes('oxid')) return '#2A2727';
  return '#D8D8D8';
}

function parsePricePair(rawRegular: unknown, rawSale: unknown, rawPrice: unknown) {
  const p = parseFloat(String(rawPrice || '0'));
  const r = parseFloat(String(rawRegular || '0'));
  const s = parseFloat(String(rawSale || '0'));
  const regular = !Number.isNaN(r) && r > 0 ? r : !Number.isNaN(p) && p > 0 ? p : 0;
  const sale = !Number.isNaN(s) && s > 0 ? s : regular;
  const effectiveRegular = Math.max(regular, sale);
  const priceUSD = sale > 0 ? Math.max(1, Math.round(sale / 80)) : 0;
  const originalPriceUSD = effectiveRegular > 0 ? Math.max(priceUSD, Math.round(effectiveRegular / 80)) : priceUSD;
  return { salePrice: sale, regularPrice: effectiveRegular, priceUSD, originalPriceUSD };
}

interface WooImage {
  src?: string;
}

interface WooCategoryRaw {
  id: number;
  name: string;
  slug: string;
  image?: WooImage | null;
  count?: number;
  menu_order?: number;
  description?: string;
}

interface WooAttributeRaw {
  name?: string;
  option?: string;
  options?: string[];
}

interface WooStockFields {
  manage_stock?: boolean;
  stock_quantity?: number | null;
  stock_status?: string;
}

interface WooVariationRaw extends WooStockFields {
  id: number;
  status?: string;
  regular_price?: string;
  sale_price?: string;
  price?: string;
  sku?: string;
  image?: WooImage | null;
  attributes?: WooAttributeRaw[];
}

interface WooReviewRaw {
  id: number;
  reviewer?: string;
  rating?: number;
  date_created?: string;
  review?: string;
  verified?: boolean;
}

interface WooProductRaw extends WooStockFields {
  id: number;
  type?: string;
  status?: string;
  catalog_visibility?: string;
  name?: string;
  slug?: string;
  regular_price?: string;
  sale_price?: string;
  price?: string;
  sku?: string;
  images?: WooImage[];
  categories?: Array<{ name?: string }>;
  tags?: Array<{ name?: string }>;
  attributes?: WooAttributeRaw[];
  weight?: string;
  variations?: number[];
  dimensions?: { length?: string; width?: string; height?: string };
  short_description?: string;
  description?: string;
  featured?: boolean;
  average_rating?: string;
  rating_count?: number;
}

function extractInStock(item: WooStockFields): { inStock: boolean; manageStock: boolean; stockQuantity: number | null } {
  const manageStock = Boolean(item.manage_stock);
  const qty =
    manageStock && typeof item.stock_quantity === 'number' && !Number.isNaN(item.stock_quantity)
      ? Math.max(0, item.stock_quantity)
      : null;
  const statusOk = item.stock_status !== 'outofstock';
  const qtyOk = qty === null || qty > 0;
  return { inStock: statusOk && qtyOk, manageStock, stockQuantity: qty };
}

async function fetchVariations(productId: number, fallbackImages: string[]): Promise<ProductVariant[]> {
  try {
    const res = await fetch(buildWcUrl(`/wp-json/wc/v3/products/${productId}/variations`, { per_page: 100 }), {
      headers: { Authorization: getAuthHeader(), 'Content-Type': 'application/json' },
      cache: 'no-store',
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return [];
    const data = await res.json();
    if (!Array.isArray(data) || data.length === 0) return [];

    return (data as WooVariationRaw[])
      .filter((v) => !v.status || v.status === 'publish')
      .map((v): ProductVariant => {
        const prices = parsePricePair(v.regular_price, v.sale_price, v.price);
        const stock = extractInStock(v);
        const attrLabel = Array.isArray(v.attributes)
          ? v.attributes
              .map((a) => a?.option)
              .filter(Boolean)
              .join(' / ')
          : '';
        const name = attrLabel || `Option #${v.id}`;
        const varImgSrc = v.image?.src;
        const varImages = varImgSrc
          ? [varImgSrc, ...fallbackImages.filter((src) => src !== varImgSrc)]
          : fallbackImages;

        return {
          id: `wc-var-${productId}-${v.id}`,
          variationId: Number(v.id),
          name,
          colorHex: colorHexFromName(name),
          priceINR: prices.salePrice,
          originalPriceINR: prices.regularPrice,
          priceUSD: prices.priceUSD,
          originalPriceUSD: prices.originalPriceUSD,
          sku: v.sku || `NIHI-WC-${productId}-${v.id}`,
          inStock: stock.inStock,
          manageStock: stock.manageStock,
          stockQuantity: stock.stockQuantity,
          images: varImages.length > 0 ? varImages : [FALLBACK_JEWELRY_IMAGE],
        };
      });
  } catch {
    return [];
  }
}

async function fetchProductReviews(productId: number): Promise<Review[]> {
  try {
    const res = await fetch(
      buildWcUrl('/wp-json/wc/v3/products/reviews', { product: productId, status: 'approved', per_page: 20 }),
      {
        headers: { Authorization: getAuthHeader(), 'Content-Type': 'application/json' },
        cache: 'no-store',
        signal: AbortSignal.timeout(6000),
      }
    );
    if (!res.ok) return [];
    const data = await res.json();
    if (!Array.isArray(data)) return [];
    return (data as WooReviewRaw[]).map((r): Review => ({
      id: `wc-rev-${r.id}`,
      author: decodeHtmlEntities(r.reviewer || 'Customer'),
      rating: Math.max(1, Math.min(5, Number(r.rating) || 5)),
      date: r.date_created
        ? new Date(r.date_created).toLocaleDateString('en-IN', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
          })
        : '',
      title: '',
      comment: stripHtml(r.review),
      verified: Boolean(r.verified),
    }));
  } catch {
    return [];
  }
}

async function mapWooProduct(
  item: WooProductRaw,
  opts: { includeVariations?: boolean; includeReviews?: boolean } = {}
): Promise<Product> {
  const prices = parsePricePair(item.regular_price, item.sale_price, item.price);
  const stock = extractInStock(item);

  const images: string[] =
    Array.isArray(item.images) && item.images.length > 0
      ? item.images.map((img) => img?.src).filter((s): s is string => Boolean(s))
      : [FALLBACK_JEWELRY_IMAGE];

  const categories = Array.isArray(item.categories)
    ? item.categories.map((c) => (c?.name ? decodeHtmlEntities(c.name) : '')).filter(Boolean)
    : [];
  const tags = Array.isArray(item.tags)
    ? item.tags.map((t) => (t?.name ? decodeHtmlEntities(t.name) : '')).filter(Boolean)
    : [];
  const categoryName = categories[0] || 'Jewelry';

  const attributes: Array<{ name?: string; options?: string[] }> = Array.isArray(item.attributes)
    ? item.attributes
    : [];

  const sizeAttr = attributes.find((a) => a?.name?.toLowerCase().includes('size'));
  const hasSizes = Boolean(sizeAttr && Array.isArray(sizeAttr.options) && sizeAttr.options.length > 0);
  const availableSizes = hasSizes ? (sizeAttr!.options || []).filter((s): s is string => Boolean(s)) : undefined;

  const metalAttr = attributes.find(
    (a) =>
      a?.name?.toLowerCase().includes('metal') ||
      a?.name?.toLowerCase().includes('material') ||
      a?.name?.toLowerCase().includes('finish')
  );
  const metalLabel = metalAttr?.options?.[0] || 'Everyday Jewelry';

  const weightNum = parseFloat(String(item.weight || ''));
  const weightGrams = !Number.isNaN(weightNum) && weightNum > 0 ? weightNum : undefined;

  let variants: ProductVariant[] = [];
  if (item.type === 'variable' && opts.includeVariations !== false && Array.isArray(item.variations) && item.variations.length > 0) {
    variants = await fetchVariations(Number(item.id), images);
  }

  if (variants.length === 0) {
    const defaultVariantName = metalAttr?.options?.[0] || 'Standard';
    variants = [
      {
        id: `wc-var-${item.id}-default`,
        name: defaultVariantName,
        colorHex: colorHexFromName(defaultVariantName),
        priceINR: prices.salePrice,
        originalPriceINR: prices.regularPrice,
        priceUSD: prices.priceUSD,
        originalPriceUSD: prices.originalPriceUSD,
        sku: item.sku || `NIHI-WC-${item.id}`,
        inStock: stock.inStock,
        manageStock: stock.manageStock,
        stockQuantity: stock.stockQuantity,
        images,
      },
    ];
  }

  const effectivePriceINR = variants[0]?.priceINR ?? prices.salePrice;
  const reviews = opts.includeReviews ? await fetchProductReviews(Number(item.id)) : [];

  const dimensionsStr =
    item.dimensions && (item.dimensions.length || item.dimensions.width || item.dimensions.height)
      ? `${item.dimensions.length || '—'} × ${item.dimensions.width || '—'} × ${item.dimensions.height || '—'} cm`
      : undefined;

  const rawShortDesc = stripHtml(item.short_description);
  const rawDesc = stripHtml(item.description);

  const badge =
    item.featured
      ? 'Bestseller'
      : prices.regularPrice > prices.salePrice && prices.salePrice > 0
      ? 'Sale'
      : 'New Arrival';

  return {
    id: `wc-${item.id}`,
    wooId: Number(item.id),
    productType: item.type || 'simple',
    catalogVisibility: item.catalog_visibility || 'visible',
    name: decodeHtmlEntities(item.name || `Jewelry Item #${item.id}`),
    slug: item.slug || `product-${item.id}`,
    subtitle: rawShortDesc.slice(0, 120) || categoryName,
    category: categoryName,
    categories,
    tags,
    metal: metalLabel,
    rating: parseFloat(item.average_rating || '0') || 0,
    reviewCount: Number(item.rating_count) || reviews.length || 0,
    badge,
    description: rawDesc || rawShortDesc || item.name || '',
    details: [
      `${metalLabel} finish`,
      'Gift Box Packaging Included',
      ...(weightGrams ? [`Weight: ${weightGrams}g`] : []),
      ...(dimensionsStr ? [`Dimensions: ${dimensionsStr}`] : []),
    ],
    dimensions: dimensionsStr,
    weightGrams,
    warranty: '7-Day Returns',
    hallmark: '',
    allowsEngraving: true,
    engravingMaxChars: 12,
    hasSizes,
    sizeType: categoryName.toLowerCase().includes('bangle') || categoryName.toLowerCase().includes('bracelet') ? 'bangle' : 'ring',
    availableSizes,
    featuredImage: images[0],
    variants,
    priceBreakdown: {
      metalType: weightGrams ? `${metalLabel} (${weightGrams}g)` : metalLabel,
      metalWeightGrams: weightGrams || 0,
      metalRatePerGramINR: 0,
      metalCostINR: Math.round(effectivePriceINR * 0.45),
      gemstoneDescription: 'As per product specification',
      gemstoneCostINR: Math.round(effectivePriceINR * 0.3),
      makingChargesINR: Math.round(effectivePriceINR * 0.22),
      gstINR: Math.round(effectivePriceINR * 0.03),
      totalINR: effectivePriceINR,
    },
    reviews,
  };
}

/**
 * Fetch all published, visible products live from WooCommerce (zero mock fallback)
 */
export async function getProducts(
  options: { includeVariations?: boolean; search?: string } = {}
): Promise<Product[]> {
  if (!isWooCommerceConfigured()) {
    return [];
  }

  try {
    const query: Record<string, string | number | boolean> = {
      per_page: 100,
      status: 'publish',
      orderby: 'date',
      order: 'desc',
    };
    if (options.search && options.search.trim()) {
      query.search = options.search.trim();
    }

    const response = await fetch(buildWcUrl('/wp-json/wc/v3/products', query), {
        headers: { Authorization: getAuthHeader(), 'Content-Type': 'application/json' },
        cache: 'no-store',
        signal: AbortSignal.timeout(10000),
      }
    );

    if (!response.ok) {
      console.error('WooCommerce products API error:', response.status, response.statusText);
      return [];
    }

    const data = await response.json();
    if (!Array.isArray(data)) return [];

    // Exclude draft/private/hidden items strictly
    const visible = (data as WooProductRaw[]).filter(
      (item) =>
        item &&
        item.status === 'publish' &&
        item.catalog_visibility !== 'hidden'
    );

    return await Promise.all(
      visible.map((item) =>
        mapWooProduct(item, { includeVariations: options.includeVariations ?? true, includeReviews: false })
      )
    );
  } catch (error) {
    console.error('Failed to fetch from WooCommerce:', error);
    return [];
  }
}

/**
 * Fetch product categories dynamically from WooCommerce, ordered by menu_order then name
 */
export async function getCategories(): Promise<StoreCategory[]> {
  if (!isWooCommerceConfigured()) {
    return [];
  }

  try {
    const response = await fetch(
      buildWcUrl('/wp-json/wc/v3/products/categories', { per_page: 100, hide_empty: false }),
      {
        headers: { Authorization: getAuthHeader(), 'Content-Type': 'application/json' },
        cache: 'no-store',
        signal: AbortSignal.timeout(8000),
      }
    );

    if (!response.ok) return [];
    const data = await response.json();
    if (!Array.isArray(data)) return [];

    return (data as WooCategoryRaw[])
      .filter((cat) => !(cat.slug === 'uncategorized' && (cat.count || 0) === 0))
      .map((cat): StoreCategory => ({
        id: String(cat.id),
        name: decodeHtmlEntities(cat.name),
        slug: cat.slug,
        image: cat.image?.src || FALLBACK_JEWELRY_IMAGE,
        itemCount: Number(cat.count) || 0,
        menuOrder: Number(cat.menu_order) || 0,
        description: stripHtml(cat.description) || `Handcrafted ${cat.name}`,
      }))
      .sort((a, b) => a.menuOrder - b.menuOrder || a.name.localeCompare(b.name));
  } catch (err) {
    console.error('Error fetching WooCommerce categories:', err);
    return [];
  }
}

/**
 * Fetch a single published product by slug or ID (includes live variations & approved reviews)
 */
export async function getProductBySlug(slug: string): Promise<Product | undefined> {
  if (!isWooCommerceConfigured() || !slug) {
    return undefined;
  }

  const decodedSlug = decodeURIComponent(slug).trim();

  try {
    // 1. Fast direct lookup by slug
    const bySlugRes = await fetch(
      buildWcUrl('/wp-json/wc/v3/products', { slug: decodedSlug, status: 'publish', per_page: 5 }),
      {
        headers: { Authorization: getAuthHeader(), 'Content-Type': 'application/json' },
        cache: 'no-store',
        signal: AbortSignal.timeout(8000),
      }
    );
    if (bySlugRes.ok) {
      const list = await bySlugRes.json();
      if (Array.isArray(list)) {
        const match = (list as WooProductRaw[]).find(
          (p) => p.status === 'publish' && p.catalog_visibility !== 'hidden'
        );
        if (match) {
          return await mapWooProduct(match, { includeVariations: true, includeReviews: true });
        }
      }
    }

    // 2. Fallback lookup by numeric ID (`wc-46` or `46`)
    const numericId = decodedSlug.replace(/^wc-/, '');
    if (/^\d+$/.test(numericId)) {
      const byIdRes = await fetch(buildWcUrl(`/wp-json/wc/v3/products/${numericId}`), {
        headers: { Authorization: getAuthHeader(), 'Content-Type': 'application/json' },
        cache: 'no-store',
        signal: AbortSignal.timeout(8000),
      });
      if (byIdRes.ok) {
        const item = await byIdRes.json();
        if (item && item.status === 'publish' && item.catalog_visibility !== 'hidden') {
          return await mapWooProduct(item, { includeVariations: true, includeReviews: true });
        }
      }
    }
  } catch (err) {
    console.error('Error fetching WooCommerce product by slug:', err);
  }

  return undefined;
}

/**
 * Re-validate live WooCommerce inventory right before checkout/order creation
 */
export async function validateCartStock(items: CartItem[]): Promise<LiveStockCheckResult> {
  if (!isWooCommerceConfigured()) {
    return { ok: true, issues: [] };
  }

  const issues: LiveStockCheckResult['issues'] = [];

  await Promise.all(
    items.map(async (item) => {
      const numericProductId = String(item.productId || '').replace(/\D/g, '');
      if (!numericProductId) return;

      const endpoint = item.variationId
        ? `/wp-json/wc/v3/products/${numericProductId}/variations/${item.variationId}`
        : `/wp-json/wc/v3/products/${numericProductId}`;

      try {
        const res = await fetch(buildWcUrl(endpoint), {
          headers: { Authorization: getAuthHeader(), 'Content-Type': 'application/json' },
          cache: 'no-store',
          signal: AbortSignal.timeout(6000),
        });

        if (res.status === 404) {
          issues.push({
            productId: item.productId,
            productName: item.productName,
            reason: `"${item.productName}" is no longer available. Please remove it from your cart.`,
            availableQuantity: 0,
          });
          return;
        }
        if (!res.ok) return;

        const live = await res.json();
        if (live.status && live.status !== 'publish') {
          issues.push({
            productId: item.productId,
            productName: item.productName,
            reason: `"${item.productName}" is currently unavailable. Please remove it from your cart.`,
            availableQuantity: 0,
          });
          return;
        }

        const stock = extractInStock(live);
        if (!stock.inStock) {
          issues.push({
            productId: item.productId,
            productName: item.productName,
            reason: `"${item.productName}" is sold out. Please remove it from your cart.`,
            availableQuantity: 0,
          });
          return;
        }

        if (stock.manageStock && stock.stockQuantity !== null && item.quantity > stock.stockQuantity) {
          issues.push({
            productId: item.productId,
            productName: item.productName,
            reason: `Only ${stock.stockQuantity} left in stock for "${item.productName}". Please reduce the quantity.`,
            availableQuantity: stock.stockQuantity,
          });
        }
      } catch {
        // Avoid falsely blocking checkout on transient timeout
      }
    })
  );

  return { ok: issues.length === 0, issues };
}
