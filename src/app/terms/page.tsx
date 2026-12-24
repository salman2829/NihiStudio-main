import React from 'react';
import Link from 'next/link';
import { Truck, RefreshCw, FileText, Sparkles } from 'lucide-react';
import { SITE_CONFIG } from '@/config/site';

export const metadata = {
  title: 'Terms of Service | Nihi Studio',
  description: 'Terms and conditions for purchasing jewelry from Nihi Studio.',
};

export default function TermsOfServicePage() {
  return (
    <div className="bg-[#FAF7F5] min-h-screen py-12 sm:py-16">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        {/* Header */}
        <div className="text-center space-y-4">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FDF0F3] text-[#E9708A] text-xs font-bold uppercase tracking-widest border border-[#F6D0D9]">
            <FileText className="w-4 h-4 text-[#E9708A]" /> Legal Agreement
          </div>
          <h1 className="text-3xl sm:text-4xl font-serif font-bold text-gray-900">
            Terms of Service
          </h1>
          <p className="text-sm text-gray-600 max-w-2xl mx-auto">
            Please review these terms governing your purchase and use of the <strong>Nihi Studio</strong> online jewelry boutique.
          </p>
          <p className="text-xs text-gray-400">Effective Date: September 2026</p>
        </div>

        {/* Section 1: Product Information & Care */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#EFE9E6] shadow-sm space-y-4">
          <h2 className="text-lg font-serif font-bold text-gray-900 flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[#D4AF37]" /> 1. Product Information &amp; Care
          </h2>
          <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
            Product specifications, sizing details, and pricing are displayed on each product page. For best longevity, store jewelry in its protective box away from moisture and direct perfume spray.
          </p>
        </div>

        {/* Section 2: Orders, Payments & COD */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#EFE9E6] shadow-sm space-y-4">
          <h2 className="text-lg font-serif font-bold text-gray-900 flex items-center gap-2">
            <Truck className="w-5 h-5 text-[#E9708A]" /> 2. Shipping, Payments &amp; Cash on Delivery
          </h2>
          <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
            • <strong>Online Payments</strong>: Processed securely via Razorpay (UPI, Credit/Debit Cards, NetBanking).
          </p>
          <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
            • <strong>Cash on Delivery (COD)</strong>: Available across serviceable Indian PIN codes. Customers must provide an accurate mobile number and make payment upon package handover.
          </p>
          <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
            • <strong>Delivery Timelines</strong>: Orders are dispatched within 24–48 business hours with tamper-evident insured packaging. Estimated delivery is 3–5 business days within India, and 5–8 business days for USA &amp; international destinations.
          </p>
        </div>

        {/* Section 3: 7-Day Returns */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#EFE9E6] shadow-sm space-y-4">
          <h2 className="text-lg font-serif font-bold text-gray-900 flex items-center gap-2">
            <RefreshCw className="w-5 h-5 text-blue-600" /> 3. 7-Day Returns
          </h2>
          <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
            Unused jewelry in original packaging may be returned within <strong>7 days of delivery</strong>. Personalized/custom engraved items are eligible for replacement only if damaged or defective upon arrival. Contact{' '}
            <a href={`mailto:${SITE_CONFIG.supportEmail}`} className="text-[#E9708A] font-bold hover:underline">
              {SITE_CONFIG.supportEmail}
            </a>{' '}
            ({SITE_CONFIG.supportHours}).
          </p>
        </div>

        {/* Section 4: Governing Law & Grievance */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#EFE9E6] shadow-sm space-y-4">
          <h2 className="text-lg font-serif font-bold text-gray-900">
            4. Governing Law &amp; Jurisdiction
          </h2>
          <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
            These Terms shall be governed by and construed in accordance with the laws of India. Any disputes arising shall be subject to the exclusive jurisdiction of the competent courts in India.
          </p>
        </div>

        <div className="text-center pt-4">
          <Link
            href="/shop"
            className="inline-flex items-center gap-2 px-8 py-3.5 bg-[#1A1818] hover:bg-black text-white text-xs font-semibold uppercase tracking-widest rounded-xl transition-all shadow-md"
          >
            Continue Shopping
          </Link>
        </div>
      </div>
    </div>
  );
}
