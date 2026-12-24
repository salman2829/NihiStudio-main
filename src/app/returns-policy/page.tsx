import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { RotateCcw, RefreshCw, AlertCircle, ArrowRight } from 'lucide-react';
import { SITE_CONFIG } from '@/config/site';

export const metadata: Metadata = {
  title: `Returns & Refund Policy | ${SITE_CONFIG.name}`,
  description: 'Simple 7-day returns and refund details for Nihi Studio orders.',
  alternates: { canonical: `${SITE_CONFIG.url}/returns-policy` },
};

export default function ReturnsPolicyPage() {
  return (
    <div className="bg-[#FAF7F5] min-h-screen py-12 sm:py-16">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="text-center space-y-3">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FDF0F3] text-[#E9708A] text-xs font-bold uppercase tracking-widest border border-[#F5D5DD]">
            <RotateCcw className="w-4 h-4 text-[#D4AF37]" /> 7-Day Returns
          </div>
          <h1 className="text-3xl sm:text-4xl font-serif font-bold text-[#1A1818]">
            Returns &amp; Refund Policy
          </h1>
          <p className="text-xs sm:text-sm text-gray-600 max-w-2xl mx-auto">
            We offer straightforward <strong>7-day returns</strong> on eligible items so you can shop with confidence.
          </p>
        </div>

        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#EFE9E6] shadow-sm space-y-6 text-xs sm:text-sm text-gray-600 leading-relaxed">
          <section className="space-y-2">
            <h2 className="text-lg font-serif font-bold text-[#1A1818] flex items-center gap-2">
              <RotateCcw className="w-5 h-5 text-[#E9708A]" /> 1. 7-Day Returns Eligibility
            </h2>
            <p>
              Unused items in original condition with intact tags and packaging may be returned within <strong>7 days of delivery</strong>.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-serif font-bold text-[#1A1818] flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-[#D4AF37]" /> 2. Personalized &amp; Custom Engraved Items
            </h2>
            <p>
              Custom-engraved items are made uniquely to order and are eligible for replacement in case of manufacturing defects or transit damage.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-serif font-bold text-[#1A1818] flex items-center gap-2">
              <RefreshCw className="w-5 h-5 text-emerald-600" /> 3. How to Request a Return &amp; Refund
            </h2>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                Email{' '}
                <a href={`mailto:${SITE_CONFIG.supportEmail}`} className="text-[#E9708A] font-semibold hover:underline">
                  {SITE_CONFIG.supportEmail}
                </a>{' '}
                or message us on WhatsApp ({SITE_CONFIG.whatsappDisplay}) within <strong>7 days of delivery</strong> with your Order ID.
              </li>
              <li>Our support team is available <strong>{SITE_CONFIG.supportHours}</strong> to guide you through the return process.</li>
              <li>Once received and inspected, approved prepaid refunds are initiated via <strong>Razorpay</strong> back to the original payment method and typically reflect within <strong>5–7 business days</strong>.</li>
            </ul>
          </section>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-4">
          <Link
            href="/contact"
            className="inline-flex items-center gap-2 px-7 py-3 bg-[#1A1818] hover:bg-black text-white text-xs font-semibold uppercase tracking-widest rounded-xl transition-all shadow-md"
          >
            Request a Return <ArrowRight className="w-4 h-4 text-[#E9708A]" />
          </Link>
          <Link href="/shipping-policy" className="text-xs font-semibold text-[#C94D6A] hover:underline">
            View Shipping Policy
          </Link>
        </div>
      </div>
    </div>
  );
}
