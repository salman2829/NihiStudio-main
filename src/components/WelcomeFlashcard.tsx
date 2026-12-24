'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Sparkles, Copy, Check, ArrowRight, Gift } from 'lucide-react';
import { useStore } from '@/store/useStore';
import { WELCOME_PROMO_CONFIG } from '@/config/promo';

interface PromoPayload {
  enabled: boolean;
  delayMs: number;
  cooldownHours: number;
  badgeText: string;
  headline: string;
  offerMessage: string;
  discountHighlight: string;
  couponCode: string;
  ctaText: string;
  ctaHref: string;
  footnote: string;
}

const SESSION_KEY = 'nihi_welcome_promo_session';
const STORAGE_KEY = 'nihi_welcome_promo_dismissed_at';

export default function WelcomeFlashcard() {
  const [isOpen, setIsOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [promo, setPromo] = useState<PromoPayload>({ ...WELCOME_PROMO_CONFIG });

  const markSeen = useCallback(() => {
    try {
      sessionStorage.setItem(SESSION_KEY, '1');
      localStorage.setItem(STORAGE_KEY, String(Date.now()));
    } catch {
      // Ignore storage access errors in restricted modes
    }
  }, []);

  const handleClose = useCallback(() => {
    markSeen();
    setIsOpen(false);
  }, [markSeen]);

  useEffect(() => {
    if (!WELCOME_PROMO_CONFIG.enabled) return;

    let timer: ReturnType<typeof setTimeout> | undefined;
    let cancelled = false;

    const alreadySeenRecently = (cooldownHours: number): boolean => {
      try {
        if (sessionStorage.getItem(SESSION_KEY) === '1') return true;
        const lastRaw = localStorage.getItem(STORAGE_KEY);
        if (lastRaw) {
          const lastMs = Number(lastRaw);
          const ttlMs = cooldownHours * 60 * 60 * 1000;
          if (!Number.isNaN(lastMs) && Date.now() - lastMs < ttlMs) {
            return true;
          }
        }
      } catch {
        return false;
      }
      return false;
    };

    if (alreadySeenRecently(WELCOME_PROMO_CONFIG.cooldownHours)) {
      return;
    }

    async function initPromo() {
      let activePromo: PromoPayload = { ...WELCOME_PROMO_CONFIG };
      try {
        const res = await fetch('/api/promo', { cache: 'no-store' });
        if (res.ok) {
          const data = await res.json();
          if (data && typeof data.enabled === 'boolean') {
            activePromo = { ...activePromo, ...data };
          }
        }
      } catch {
        // Fallback smoothly to static config
      }

      if (cancelled || !activePromo.enabled) return;
      if (alreadySeenRecently(activePromo.cooldownHours)) return;

      setPromo(activePromo);
      const delay = Math.min(2500, Math.max(1200, activePromo.delayMs || 1800));

      timer = setTimeout(() => {
        if (cancelled) return;
        const state = useStore.getState();
        const otherModalOpen =
          state.isAuthModalOpen ||
          state.isCartOpen ||
          state.isSearchOpen ||
          state.isSizeModalOpen;
        if (!otherModalOpen) {
          markSeen();
          setIsOpen(true);
        }
      }, delay);
    }

    void initPromo();

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [markSeen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, handleClose]);

  const handleCopyCode = async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(promo.couponCode);
      } else {
        const el = document.createElement('textarea');
        el.value = promo.couponCode;
        el.style.position = 'fixed';
        el.style.opacity = '0';
        document.body.appendChild(el);
        el.select();
        document.execCommand('copy');
        document.body.removeChild(el);
      }
      setCopied(true);
      useStore.getState().showToast(`Promo code ${promo.couponCode} copied!`, 'success');
      setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(true);
      useStore.getState().showToast(`Promo code ${promo.couponCode} copied!`, 'success');
      setTimeout(() => setCopied(false), 2200);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="welcome-promo-heading"
          className="fixed inset-0 z-[95] flex items-center justify-center p-4 sm:p-6"
          style={{ perspective: 1200 }}
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={handleClose}
            className="fixed inset-0 bg-black/55 backdrop-blur-md"
          />

          {/* 3D Animated Flashcard */}
          <motion.div
            initial={{ opacity: 0, rotateX: 16, y: 28, scale: 0.94 }}
            animate={{ opacity: 1, rotateX: 0, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96, transition: { duration: 0.18 } }}
            transition={{ type: 'spring', stiffness: 280, damping: 24 }}
            className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden border border-[#EFE9E6] z-10"
          >
            {/* Top Luxury Accent Bar */}
            <div className="h-1.5 w-full bg-gradient-to-r from-[#E9708A] via-[#D4AF37] to-[#E9708A]" />

            {/* Close (X) Button */}
            <button
              type="button"
              onClick={handleClose}
              aria-label="Close welcome offer"
              className="absolute top-4 right-4 p-2 rounded-full text-gray-400 hover:text-gray-800 hover:bg-[#FAF7F5] transition-colors z-20 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Card Header */}
            <div className="bg-gradient-to-b from-[#FDF0F3]/80 via-[#FAF7F5]/60 to-white px-6 sm:px-8 pt-8 pb-4 text-center">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white text-[#C94D6A] text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.18em] border border-[#F5D5DD] shadow-2xs mb-3">
                <Sparkles className="w-3.5 h-3.5 text-[#D4AF37]" />
                <span>{promo.badgeText}</span>
              </div>

              <h2
                id="welcome-promo-heading"
                className="font-serif text-3xl sm:text-4xl font-bold text-[#1A1818] leading-tight"
              >
                {promo.headline}
              </h2>

              <div className="mt-2.5 inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#1A1818] text-white text-xs font-bold tracking-wider uppercase">
                <Gift className="w-3.5 h-3.5 text-[#D4AF37]" />
                <span>{promo.discountHighlight}</span>
              </div>
            </div>

            {/* Card Body */}
            <div className="px-6 sm:px-8 pb-7 pt-2 text-center space-y-5">
              <p className="text-xs sm:text-sm text-gray-600 leading-relaxed max-w-sm mx-auto">
                {promo.offerMessage}
              </p>

              {/* Highlighted Coupon Code Box */}
              <div className="bg-[#FAF7F5] border-2 border-dashed border-[#E9708A]/60 rounded-2xl p-3.5 sm:p-4 flex items-center justify-between gap-3">
                <div className="text-left min-w-0">
                  <span className="block text-[10px] font-bold uppercase tracking-widest text-gray-400">
                    Use Promo Code
                  </span>
                  <span className="block font-mono text-lg sm:text-xl font-extrabold tracking-[0.16em] text-[#1A1818] truncate">
                    {promo.couponCode}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleCopyCode}
                  className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all shrink-0 cursor-pointer shadow-xs ${
                    copied
                      ? 'bg-emerald-600 text-white'
                      : 'bg-[#FDF0F3] hover:bg-[#E9708A] text-[#C94D6A] hover:text-white border border-[#F5D5DD]'
                  }`}
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy Code</span>
                    </>
                  )}
                </button>
              </div>

              {/* Primary CTA */}
              <Link
                href={promo.ctaHref}
                onClick={handleClose}
                className="w-full py-3.5 px-6 bg-[#1A1818] hover:bg-black text-white text-xs sm:text-sm font-semibold uppercase tracking-widest rounded-2xl inline-flex items-center justify-center gap-2 shadow-lg hover:shadow-xl transition-all group"
              >
                <span>{promo.ctaText}</span>
                <ArrowRight className="w-4 h-4 text-[#E9708A] group-hover:translate-x-1 transition-transform" />
              </Link>

              <p className="text-[11px] text-gray-400 leading-relaxed">
                {promo.footnote}
              </p>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
