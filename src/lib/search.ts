import { Product } from './types';

function normalize(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Simple English singular/plural stemmer tailored for jewelry search terms.
 * e.g. "chains" -> "chain", "rings" -> "ring", "watches" -> "watch", "ladies" -> "lady"
 */
export function stemWord(word: string): string {
  if (word.length <= 2) return word;
  if (word.endsWith('ies') && word.length > 4) {
    return word.slice(0, -3) + 'y';
  }
  if (word.endsWith('es') && /(ch|sh|x|z|s)es$/.test(word) && word.length > 4) {
    return word.slice(0, -2);
  }
  if (word.endsWith('s') && !word.endsWith('ss') && word.length > 3) {
    return word.slice(0, -1);
  }
  return word;
}

/**
 * Normalize a search query to send to WooCommerce REST API `?search=`
 * (using singular stems so "chains" also hits "chain" products on the backend).
 */
export function buildWooSearchParam(query: string): string {
  const clean = normalize(query);
  if (!clean) return '';
  return clean.split(' ').map(stemWord).join(' ');
}

/**
 * Case-insensitive, partial, plural/singular-aware search across title,
 * subtitle, categories, tags, metal, description, and SKU.
 */
export function matchesProductSearch(product: Product, rawQuery: string): boolean {
  const normalizedQuery = normalize(rawQuery);
  if (!normalizedQuery) return true;

  const queryTokens = normalizedQuery.split(' ').filter(Boolean);
  const haystackParts = [
    product.name,
    product.subtitle,
    product.category,
    ...(product.categories || []),
    ...(product.tags || []),
    product.metal,
    product.description,
    ...(product.variants || []).map((v) => `${v.name} ${v.sku}`),
  ];

  const normalizedHaystack = normalize(haystackParts.filter(Boolean).join(' '));
  const haystackTokens = normalizedHaystack.split(' ').filter(Boolean);
  const stemmedHaystackTokens = haystackTokens.map(stemWord);

  return queryTokens.every((token) => {
    const stemmed = stemWord(token);
    if (normalizedHaystack.includes(token) || normalizedHaystack.includes(stemmed)) {
      return true;
    }
    return stemmedHaystackTokens.some(
      (ht) => ht.includes(stemmed) || (ht.length >= 3 && stemmed.includes(ht))
    );
  });
}
