'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import { MessageCircle } from 'lucide-react';
import { getWhatsAppUrl } from '@/config/site';

export default function WhatsAppButton() {
  const pathname = usePathname();
  const isProductPage = pathname?.startsWith('/product/');
  const isCartOrCheckout = pathname?.startsWith('/cart') || pathname?.startsWith('/checkout');

  const bottomPosition = isProductPage
    ? 'bottom-24 lg:bottom-6'
    : isCartOrCheckout
    ? 'bottom-24 sm:bottom-6'
    : 'bottom-5 sm:bottom-6';

  return (
    <a
      href={getWhatsAppUrl()}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with us on WhatsApp"
      className={`fixed right-4 sm:right-6 z-40 inline-flex items-center gap-2 px-3.5 sm:px-4 h-12 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white shadow-xl hover:shadow-2xl transition-all hover:scale-105 focus:outline-none focus:ring-2 focus:ring-emerald-400 focus:ring-offset-2 ${bottomPosition}`}
    >
      <MessageCircle className="w-5 h-5 shrink-0" />
      <span className="text-xs sm:text-sm font-semibold whitespace-nowrap">Chat with us</span>
    </a>
  );
}
