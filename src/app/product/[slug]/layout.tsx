import type { Metadata } from 'next';
import { getProductBySlug } from '@/lib/woocommerce';
import { SITE_CONFIG } from '@/config/site';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);

  if (!product) {
    return {
      title: `Product Not Found | ${SITE_CONFIG.name}`,
      description: 'Explore everyday jewelry and thoughtful gifts at Nihi Studio.',
    };
  }

  const price = product.variants?.[0]?.priceINR;
  const title = `${product.name} | ${SITE_CONFIG.name}`;
  const description = (
    product.subtitle ||
    product.description ||
    `Shop ${product.name} in ${product.metal} at Nihi Studio.`
  ).slice(0, 155);
  const canonicalUrl = `${SITE_CONFIG.url.replace(/\/+$/, '')}/product/${encodeURIComponent(product.slug)}`;
  const ogImage = product.featuredImage || '/logo.png';

  return {
    title,
    description: price ? `${description} — Starting at ₹${price.toLocaleString('en-IN')}.` : description,
    alternates: { canonical: canonicalUrl },
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      siteName: SITE_CONFIG.name,
      type: 'website',
      images: [{ url: ogImage, alt: product.name }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [ogImage],
    },
  };
}

export default function ProductSlugLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
