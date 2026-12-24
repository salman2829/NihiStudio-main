import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { Truck, Clock, ShieldCheck, Globe, ArrowRight } from 'lucide-react';
import { SITE_CONFIG } from '@/config/site';

export const metadata: Metadata = {
  title: `Shipping Policy | ${SITE_CONFIG.name}`,
  description: 'Express insured shipping rates, dispatch timelines, and India & international delivery coverage at Nihi Studio.',
  alternates: { canonical: `${SITE_CONFIG.url}/shipping-policy` },
};

export default function ShippingPolicyPage() {
  return (
    <div className="bg-[#FAF7F5] min-h-screen py-12 sm:py-16">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="text-center space-y-3">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FDF0F3] text-[#E9708A] text-xs font-bold uppercase tracking-widest border border-[#F5D5DD]">
            <Truck className="w-4 h-4 text-[#D4AF37]" /> Delivery & Dispatch
          </div>
          <h1 className="text-3xl sm:text-4xl font-serif font-bold text-[#1A1818]">Shipping Policy</h1>
          <p className="text-xs sm:text-sm text-gray-600 max-w-2xl mx-auto">
            Every Nihi Studio piece is dispatched in discreet, tamper-evident luxury packaging with full transit insurance.
          </p>
        </div>

        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#EFE9E6] shadow-sm space-y-6 text-xs sm:text-sm text-gray-600 leading-relaxed">
          <section className="space-y-2">
            <h2 className="text-lg font-serif font-bold text-[#1A1818] flex items-center gap-2">
              <Clock className="w-5 h-5 text-[#E9708A]" /> 1. Order Processing & Dispatch
            </h2>
            <p>
              Ready-to-ship orders are processed, quality-checked, and handed over to our courier partners (via Shiprocket) within <strong>24–48 business hours</strong>. Custom laser-engraved jewelry may take up to 1 additional business day.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-serif font-bold text-[#1A1818] flex items-center gap-2">
              <Truck className="w-5 h-5 text-[#D4AF37]" /> 2. Shipping Rates & Free Shipping Thresholds
            </h2>
            <ul className="list-disc pl-5 space-y-1.5">
              <li><strong>India (INR):</strong> FREE Express Insured Shipping on orders of ₹{SITE_CONFIG.shipping.freeThresholdINR.toLocaleString('en-IN')} and above (₹{SITE_CONFIG.shipping.flatRateINR} flat fee below ₹{SITE_CONFIG.shipping.freeThresholdINR.toLocaleString('en-IN')}).</li>
              <li><strong>USA &amp; International (USD):</strong> FREE Express Shipping on orders of ${SITE_CONFIG.shipping.freeThresholdUSD} and above (${SITE_CONFIG.shipping.flatRateUSD} flat fee below ${SITE_CONFIG.shipping.freeThresholdUSD}).</li>
              <li><strong>Luxury Velvet Gift Box Add-On:</strong> Optional gift wrap with wax-sealed card is ₹{SITE_CONFIG.shipping.giftWrapINR} (India) / ${SITE_CONFIG.shipping.giftWrapUSD} (US).</li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-serif font-bold text-[#1A1818] flex items-center gap-2">
              <Globe className="w-5 h-5 text-emerald-600" /> 3. Estimated Delivery Timelines
            </h2>
            <ul className="list-disc pl-5 space-y-1.5">
              <li><strong>Metro Cities (India):</strong> 2–4 business days after dispatch.</li>
              <li><strong>Rest of India (19,000+ PIN codes):</strong> 4–6 business days after dispatch.</li>
              <li><strong>United States &amp; Global:</strong> 5–8 business days after dispatch (customs duties, if any, are borne by the recipient).</li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-serif font-bold text-[#1A1818] flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-[#E9708A]" /> 4. Insured Delivery &amp; Tamper-Evident Packaging
            </h2>
            <p>
              All parcels are 100% insured until delivered to your doorstep. Please do not accept packages whose outer tamper-evident seal appears damaged; contact us immediately at <a href={`mailto:${SITE_CONFIG.supportEmail}`} className="text-[#E9708A] font-semibold hover:underline">{SITE_CONFIG.supportEmail}</a> with photos.
            </p>
          </section>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-4">
          <Link
            href="/track-order"
            className="inline-flex items-center gap-2 px-7 py-3 bg-[#1A1818] hover:bg-black text-white text-xs font-semibold uppercase tracking-widest rounded-xl transition-all shadow-md"
          >
            Track Your Order <ArrowRight className="w-4 h-4 text-[#E9708A]" />
          </Link>
          <Link href="/shop" className="text-xs font-semibold text-[#C94D6A] hover:underline">
            Continue Shopping
          </Link>
        </div>
      </div>
    </div>
  );
}
