import type { Metadata } from 'next';
import { SITE_CONFIG } from '@/config/site';

export const metadata: Metadata = {
  title: `Track Your Order | ${SITE_CONFIG.name}`,
  description: 'Track your Nihi Studio fine jewelry order status and live courier delivery details.',
  alternates: { canonical: `${SITE_CONFIG.url}/track-order` },
};

export default function TrackOrderLayout({ children }: { children: React.ReactNode }) {
  return children;
}
