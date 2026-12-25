'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Mail, ArrowRight, ShieldCheck, Sparkles, Check, MessageCircle, Clock, Loader2, AlertCircle } from 'lucide-react';
import { useStore } from '@/store/useStore';
import { SITE_CONFIG, getWhatsAppUrl } from '@/config/site';

export default function Footer() {
  const [email, setEmail] = useState('');
  const [isSubscribing, setIsSubscribing] = useState(false);
  const [subscribed, setSubscribed] = useState(false);
  const [subscribeFeedback, setSubscribeFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const { setIsSizeModalOpen } = useStore();

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned)) {
      setSubscribeFeedback({ type: 'error', text: 'Please enter a valid email address.' });
      return;
    }

    setIsSubscribing(true);
    setSubscribeFeedback(null);
    try {
      const res = await fetch('/api/newsletter/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleaned }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSubscribed(false);
        setSubscribeFeedback({
          type: 'error',
          text: data.error || 'Could not complete your subscription right now. Please try again.',
        });
      } else {
        setSubscribed(true);
        setEmail('');
        setSubscribeFeedback({
          type: 'success',
          text: data.message || 'Subscribed! Check your inbox for your welcome offer.',
        });
        setTimeout(() => setSubscribed(false), 6000);
      }
    } catch {
      setSubscribed(false);
      setSubscribeFeedback({
        type: 'error',
        text: 'Network error. Please check your connection and try again.',
      });
    } finally {
      setIsSubscribing(false);
    }
  };

  return (
    <footer className="bg-[#141212] text-white pt-16 pb-10 border-t border-neutral-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Newsletter Banner */}
        <div className="bg-gradient-to-r from-[#221C1D] via-[#2D1F23] to-[#221C1D] rounded-3xl p-6 sm:p-10 border border-neutral-800 mb-14">
          <div className="max-w-3xl mx-auto text-center space-y-3">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-[#D4AF37] text-xs font-semibold uppercase tracking-widest">
              <Sparkles className="w-3.5 h-3.5" /> Exclusive Privileges
            </div>
            <h3 className="text-2xl sm:text-3xl font-serif font-medium text-white">
              Unlock 10% Off Your First Nihi Studio Piece
            </h3>
            <p className="text-xs sm:text-sm text-gray-300 max-w-lg mx-auto">
              Subscribe to receive early access to new limited drops, secret festive sales, and personal styling tips.
            </p>

            <form onSubmit={handleSubscribe} noValidate className="pt-2 space-y-2.5 max-w-md mx-auto">
              <div className="flex flex-col sm:flex-row gap-2">
                <div className="relative flex-1">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    type="email"
                    value={email}
                    disabled={isSubscribing}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (subscribeFeedback) setSubscribeFeedback(null);
                    }}
                    placeholder="Enter your email address"
                    required
                    className="w-full pl-10 pr-4 py-3 bg-white/10 border border-white/20 rounded-full text-xs sm:text-sm text-white placeholder-gray-400 focus:outline-none focus:border-[#E9708A] disabled:opacity-60"
                  />
                </div>
                <button
                  type="submit"
                  disabled={isSubscribing}
                  className="px-6 py-3 bg-[#E9708A] hover:bg-[#C94D6A] text-white text-xs font-bold uppercase tracking-widest rounded-full transition-all flex items-center justify-center gap-1.5 shrink-0 disabled:opacity-60 cursor-pointer"
                >
                  {isSubscribing ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" /> Sending
                    </>
                  ) : subscribed ? (
                    <>
                      <Check className="w-4 h-4" /> Subscribed
                    </>
                  ) : (
                    <>
                      Subscribe <ArrowRight className="w-3.5 h-3.5" />
                    </>
                  )}
                </button>
              </div>
              {subscribeFeedback && (
                <p
                  role="status"
                  className={`text-xs flex items-center justify-center gap-1.5 ${
                    subscribeFeedback.type === 'success' ? 'text-emerald-300' : 'text-rose-300'
                  }`}
                >
                  {subscribeFeedback.type === 'success' ? (
                    <Check className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span>{subscribeFeedback.text}</span>
                </p>
              )}
            </form>
          </div>
        </div>

        {/* Links Grid */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-8 pb-12 border-b border-neutral-800 text-xs text-gray-400">

          {/* Brand Col */}
          <div className="col-span-2 space-y-4">
            <Link href="/" className="inline-block group">
              <span className="font-serif text-2xl font-bold tracking-tight text-white block group-hover:text-[#E9708A] transition-colors">
                NIHI STUDIO
              </span>
              <span className="text-[9px] font-semibold tracking-[0.25em] text-[#D4AF37] uppercase block -mt-1">
                Everyday Fine Jewelry
              </span>
            </Link>
            <p className="text-xs text-gray-400 leading-relaxed max-w-sm">
              Nihi Studio crafts timeless, modern everyday jewelry designed for effortless elegance and thoughtful gifting.
            </p>
            <div className="flex items-center gap-3 text-xs text-gray-300">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>7-Day Returns • Express Insured Shipping</span>
            </div>
            <div className="space-y-1.5 text-xs text-gray-400 pt-1">
              <p className="flex items-center gap-2">
                <Clock className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
                <span>Support: {SITE_CONFIG.supportHours}</span>
              </p>
              <p className="flex items-center gap-2">
                <MessageCircle className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <a
                  href={getWhatsAppUrl()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white transition-colors"
                >
                  WhatsApp: {SITE_CONFIG.whatsappDisplay}
                </a>
              </p>
            </div>
          </div>

          {/* Shop Categories */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold text-white uppercase tracking-wider">Collections</h4>
            <ul className="space-y-2">
              <li><Link href="/shop?category=Rings" className="hover:text-white transition-colors">Solitaire & Bands</Link></li>
              <li><Link href="/shop?category=Earrings" className="hover:text-white transition-colors">Huggies & Drops</Link></li>
              <li><Link href="/shop?category=Necklaces" className="hover:text-white transition-colors">Pendants & Chokers</Link></li>
              <li><Link href="/shop?category=Bracelets" className="hover:text-white transition-colors">Tennis Bracelets</Link></li>
              <li><Link href="/shop?category=Men's" className="hover:text-white transition-colors">Men&apos;s Silver Bands</Link></li>
              <li><Link href="/shop?category=Gifts" className="hover:text-white transition-colors">Velvet Gift Sets</Link></li>
            </ul>
          </div>

          {/* Customer Support */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold text-white uppercase tracking-wider">Customer Care</h4>
            <ul className="space-y-2">
              <li><Link href="/track-order" className="hover:text-white transition-colors">Track Your Order</Link></li>
              <li><Link href="/shipping-policy" className="hover:text-white transition-colors">Shipping Policy</Link></li>
              <li><Link href="/returns-policy" className="hover:text-white transition-colors">7-Day Returns</Link></li>
              <li>
                <button
                  onClick={() => setIsSizeModalOpen(true)}
                  className="hover:text-white transition-colors text-left cursor-pointer"
                >
                  Find My Ring Size
                </button>
              </li>
              <li><Link href="/contact" className="hover:text-white transition-colors">Contact Concierge</Link></li>
            </ul>
          </div>

          {/* Legal & Compliance */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold text-white uppercase tracking-wider">Legal &amp; Privacy</h4>
            <ul className="space-y-2">
              <li><Link href="/privacy" className="hover:text-white transition-colors">Privacy Policy (DPDP)</Link></li>
              <li><Link href="/terms" className="hover:text-white transition-colors">Terms &amp; Conditions</Link></li>
              <li><Link href="/shipping-policy" className="hover:text-white transition-colors">Shipping &amp; Delivery</Link></li>
              <li><Link href="/returns-policy" className="hover:text-white transition-colors">Return &amp; Refund Policy</Link></li>
              <li><Link href="/privacy#grievance" className="hover:text-white transition-colors">Grievance Redressal</Link></li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar & Zynovex Technologies Credit */}
        <div className="pt-8 border-t border-neutral-800 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-gray-400">
          <div className="flex flex-wrap items-center justify-center md:justify-start gap-2 sm:gap-4 text-center md:text-left">
            <p>© 2026 Nihi Studio Fine Jewelry Pvt. Ltd. All rights reserved.</p>
            <span className="hidden sm:inline text-neutral-700">•</span>
            <Link href="/privacy" className="hover:text-gray-300 transition-colors">DPDP Act 2023 Compliant</Link>
            <span className="hidden sm:inline text-neutral-700">•</span>
            <Link href="/terms" className="hover:text-gray-300 transition-colors">Terms</Link>
          </div>

          {/* Built by Zynovex Technologies */}
          <a
            href="https://www.zynovextechnologies.in/"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Designed & Developed by Zynovex Technologies"
            className="group flex items-center gap-2 bg-[#1A1818] hover:bg-[#221F1F] px-4 py-2 rounded-full border border-neutral-800 hover:border-blue-400/60 shadow-sm transition-colors cursor-pointer"
          >
            <span className="text-[11px] text-gray-400 group-hover:text-gray-300 font-medium transition-colors">
              Designed &amp; Developed by
            </span>
            <div className="flex items-center gap-1.5 font-bold text-white">
              <Image
                src="/zynovex-logo.png"
                alt="Zynovex Technologies"
                width={24}
                height={24}
                className="w-6 h-6 rounded-full object-cover shrink-0"
              />
              <span className="text-xs text-blue-400 group-hover:text-blue-300 font-bold tracking-wide transition-colors">
                Zynovex Technologies
              </span>
            </div>
          </a>
        </div>
      </div>
    </footer>
  );
}
