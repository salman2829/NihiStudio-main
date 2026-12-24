import type { Metadata } from 'next';
import { Cormorant_Garamond, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';
import AnnouncementBar from '@/components/AnnouncementBar';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import CartDrawer from '@/components/CartDrawer';
import SearchModal from '@/components/SearchModal';
import SizeGuideModal from '@/components/SizeGuideModal';
import AuthModal from '@/components/AuthModal';
import CookieBanner from '@/components/CookieBanner';
import WelcomeFlashcard from '@/components/WelcomeFlashcard';
import ToastContainer from '@/components/ToastContainer';
import WhatsAppButton from '@/components/WhatsAppButton';
import { SITE_CONFIG } from '@/config/site';

const cormorant = Cormorant_Garamond({
  weight: ['300', '400', '500', '600', '700'],
  variable: '--font-cormorant',
  subsets: ['latin'],
  display: 'swap',
});

const plusJakarta = Plus_Jakarta_Sans({
  weight: ['300', '400', '500', '600', '700', '800'],
  variable: '--font-plus-jakarta',
  subsets: ['latin'],
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_CONFIG.url),
  title: 'Nihi Studio | Everyday Fine Jewelry',
  description:
    'Discover everyday luxury jewelry by Nihi Studio with express insured shipping and 7-day returns.',
  keywords: [
    'fine jewelry',
    'everyday jewelry',
    'rings',
    'necklaces',
    'bracelets',
    'nihi studio',
  ],
  alternates: {
    canonical: '/',
  },
  icons: {
    icon: [
      { url: '/favicon.ico' },
      { url: '/favicon.png', type: 'image/png' },
      { url: '/logo.png', type: 'image/png' },
    ],
    shortcut: '/favicon.png',
    apple: '/logo.png',
  },
  openGraph: {
    title: 'Nihi Studio | Everyday Fine Jewelry',
    description: 'Discover everyday luxury jewelry by Nihi Studio with 7-day returns.',
    url: SITE_CONFIG.url,
    siteName: SITE_CONFIG.name,
    type: 'website',
    images: [{ url: '/logo.png', alt: 'Nihi Studio Fine Jewelry' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Nihi Studio | Everyday Fine Jewelry',
    description: 'Discover everyday luxury jewelry by Nihi Studio with 7-day returns.',
    images: ['/logo.png'],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${cormorant.variable} ${plusJakarta.variable}`}>
      <body className="min-h-screen flex flex-col bg-white text-[#1A1818] antialiased selection:bg-[#FDF0F3] selection:text-[#E9708A]">
        <AnnouncementBar />
        <Header />
        <main className="flex-grow">{children}</main>
        <Footer />

        {/* Global Drawers & Modals */}
        <CartDrawer />
        <SearchModal />
        <SizeGuideModal />
        <AuthModal />
        <WelcomeFlashcard />
        <ToastContainer />
        <WhatsAppButton />
        <CookieBanner />
      </body>
    </html>
  );
}
