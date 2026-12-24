import type { Metadata } from 'next';
import { SITE_CONFIG } from '@/config/site';

export const metadata: Metadata = {
  title: `Shop All Fine Jewelry | ${SITE_CONFIG.name}`,
  description: 'Explore rings, earrings, necklaces, bracelets, and personalized gifts by Nihi Studio.',
  alternates: { canonical: `${SITE_CONFIG.url}/shop` },
};

export default function ShopLayout({ children }: { children: React.ReactNode }) {
  return children;
}
