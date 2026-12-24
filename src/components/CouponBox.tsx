'use client';

import React, { useState } from 'react';
import { Tag, ChevronDown, X, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import { useStore } from '@/store/useStore';

interface CouponBoxProps {
  compact?: boolean;
}

export default function CouponBox({ compact = false }: CouponBoxProps) {
  const {
    appliedCoupon,
    isApplyingCoupon,
    couponFeedback,
    applyCoupon,
    removeCoupon,
    clearCouponFeedback,
    currency,
  } = useStore();

  const [isOpen, setIsOpen] = useState(Boolean(appliedCoupon));
  const [codeInput, setCodeInput] = useState('');

  const showForm = isOpen || couponFeedback?.type === 'error';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await applyCoupon(codeInput);
    if (ok) {
      setCodeInput('');
    }
  };

  const discountDisplay = appliedCoupon
    ? currency === 'USD'
      ? `$${appliedCoupon.discountUSD}`
      : `₹${appliedCoupon.discountINR.toLocaleString('en-IN')}`
    : '';

  return (
    <div className={compact ? 'space-y-2' : 'space-y-2.5'}>
      {/* Applied Coupon Pill */}
      {appliedCoupon && (
        <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900">
          <div className="flex items-center gap-2 min-w-0">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-xs font-bold font-mono tracking-wider uppercase text-emerald-800">
                  {appliedCoupon.code}
                </span>
                <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-emerald-600 text-white">
                  {appliedCoupon.discountType === 'percent'
                    ? `${appliedCoupon.amount}% OFF`
                    : `${discountDisplay} OFF`}
                </span>
                {appliedCoupon.freeShipping && (
                  <span className="text-[10px] font-semibold text-emerald-700">
                    + Free Shipping
                  </span>
                )}
              </div>
              {appliedCoupon.description && (
                <p className="text-[10px] text-emerald-700 truncate mt-0.5">
                  {appliedCoupon.description}
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={removeCoupon}
            aria-label={`Remove coupon ${appliedCoupon.code}`}
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-gray-600 hover:text-red-600 px-2 py-1 rounded-lg hover:bg-white transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            <span>Remove</span>
          </button>
        </div>
      )}

      {/* Collapsible Toggle */}
      <button
        type="button"
        onClick={() => {
          const next = !showForm;
          setIsOpen(next);
          if (!next || couponFeedback?.type === 'error') {
            clearCouponFeedback();
          }
        }}
        aria-expanded={showForm}
        className="w-full flex items-center justify-between text-xs font-semibold text-gray-700 hover:text-[#C94D6A] transition-colors py-1 cursor-pointer"
      >
        <span className="inline-flex items-center gap-1.5">
          <Tag className="w-3.5 h-3.5 text-[#E9708A]" />
          <span>Have a coupon code?</span>
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-gray-400 transition-transform duration-200 ${
            showForm ? 'rotate-180' : ''
          }`}
        />
      </button>

      {/* Collapsible Input Form */}
      {showForm && (
        <form onSubmit={handleSubmit} className="space-y-2 pt-0.5">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Tag className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={codeInput}
                onChange={(e) => {
                  setCodeInput(e.target.value.toUpperCase());
                  if (couponFeedback?.type === 'error') clearCouponFeedback();
                }}
                placeholder="Enter coupon code"
                disabled={isApplyingCoupon}
                className="w-full pl-8 pr-3 py-2 bg-[#FAF7F5] border border-[#EFE9E6] rounded-xl text-xs uppercase font-mono tracking-wider text-gray-900 placeholder:normal-case placeholder:font-sans placeholder:tracking-normal focus:outline-none focus:border-[#E9708A] focus:bg-white transition-all disabled:opacity-60"
              />
            </div>
            <button
              type="submit"
              disabled={isApplyingCoupon || !codeInput.trim()}
              className="px-4 py-2 bg-[#1A1818] hover:bg-black text-white text-xs font-semibold uppercase tracking-wider rounded-xl transition-colors disabled:opacity-50 inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              {isApplyingCoupon ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" /> Checking
                </>
              ) : (
                'Apply'
              )}
            </button>
          </div>

          {couponFeedback && (
            <div
              role="status"
              className={`flex items-start gap-1.5 text-[11px] font-medium px-2.5 py-1.5 rounded-lg ${
                couponFeedback.type === 'success'
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  : 'bg-rose-50 text-rose-700 border border-rose-200'
              }`}
            >
              {couponFeedback.type === 'success' ? (
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5 text-emerald-600" />
              ) : (
                <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-rose-600" />
              )}
              <span>{couponFeedback.text}</span>
            </div>
          )}
        </form>
      )}
    </div>
  );
}
