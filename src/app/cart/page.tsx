'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  ShoppingBag,
  Trash2,
  Plus,
  Minus,
  ArrowRight,
  ShieldCheck,
  Gift,
  Truck,
} from 'lucide-react';
import { useStore } from '@/store/useStore';
import CouponBox from '@/components/CouponBox';
import { SITE_CONFIG } from '@/config/site';

export default function CartPage() {
  const {
    cart,
    removeFromCart,
    updateQuantity,
    getCartTotal,
    getDiscountTotal,
    appliedCoupon,
    storeSettings,
    currency,
    user,
    authChecked,
    isCartLoading,
    setIsAuthModalOpen,
  } = useStore();

  const activeCart = user ? cart : [];
  const totals = getCartTotal();
  const discounts = getDiscountTotal();
  const subtotal = currency === 'INR' ? totals.inr : totals.usd;
  const discountAmount = currency === 'INR' ? discounts.inr : discounts.usd;
  const discountedSubtotal = Math.max(0, subtotal - discountAmount);

  const shippingRule = currency === 'USD' ? storeSettings?.shipping.US : storeSettings?.shipping.IN;
  const threshold =
    shippingRule?.freeThreshold !== undefined && shippingRule.freeThreshold !== null
      ? shippingRule.freeThreshold
      : currency === 'INR'
      ? SITE_CONFIG.shipping.freeThresholdINR
      : SITE_CONFIG.shipping.freeThresholdUSD;
  const flatShipping =
    shippingRule?.flatRate ?? (currency === 'INR' ? SITE_CONFIG.shipping.flatRateINR : SITE_CONFIG.shipping.flatRateUSD);
  const qualifiesFreeShipping =
    Boolean(appliedCoupon?.freeShipping) ||
    discountedSubtotal >= threshold;
  const shippingCost = qualifiesFreeShipping ? 0 : flatShipping;
  const finalTotal = discountedSubtotal + shippingCost;
  const progress = appliedCoupon?.freeShipping || threshold === 0
    ? 100
    : Math.min(100, Math.round((discountedSubtotal / threshold) * 100));
  const remaining = appliedCoupon?.freeShipping ? 0 : Math.max(0, threshold - discountedSubtotal);

  return (
    <div className="bg-[#FAF7F5]/40 min-h-screen py-8 sm:py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h1 className="text-2xl sm:text-3xl font-serif font-bold text-gray-900 mb-6">
          Your Shopping Box ({activeCart.reduce((t, i) => t + i.quantity, 0)})
        </h1>

        {!authChecked || isCartLoading ? (
          <div className="bg-white rounded-3xl p-12 text-center border border-[#EFE9E6] shadow-sm max-w-lg mx-auto space-y-3">
            <div className="w-7 h-7 border-2 border-[#E9708A] border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-xs text-gray-500">Loading your shopping box...</p>
          </div>
        ) : !user ? (
          <div className="bg-white rounded-3xl p-12 text-center border border-[#EFE9E6] shadow-sm max-w-lg mx-auto space-y-4">
            <div className="w-16 h-16 rounded-full bg-[#FDF0F3] flex items-center justify-center mx-auto text-[#E9708A]">
              <ShoppingBag className="w-8 h-8 stroke-1" />
            </div>
            <h2 className="text-xl font-serif text-gray-900 font-semibold">Sign in to view your shopping box</h2>
            <p className="text-xs text-gray-500">
              Sign in or create an account to add pieces and keep them saved in your cart until you remove them.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setIsAuthModalOpen(true, 'login')}
                className="inline-flex items-center gap-2 px-8 py-3 bg-[#1A1818] hover:bg-black text-white text-xs font-semibold uppercase tracking-wider rounded-xl transition-all shadow-md cursor-pointer"
              >
                Sign In / Register <ArrowRight className="w-4 h-4" />
              </button>
              <Link
                href="/shop"
                className="text-xs font-semibold text-[#E9708A] hover:underline"
              >
                Browse Shop
              </Link>
            </div>
          </div>
        ) : activeCart.length === 0 ? (
          <div className="bg-white rounded-3xl p-12 text-center border border-[#EFE9E6] shadow-sm max-w-lg mx-auto space-y-4">
            <div className="w-16 h-16 rounded-full bg-[#FAF7F5] flex items-center justify-center mx-auto text-gray-400">
              <ShoppingBag className="w-8 h-8 stroke-1 text-gray-300" />
            </div>
            <h2 className="text-xl font-serif text-gray-900 font-semibold">Your jewelry box is empty</h2>
            <p className="text-xs text-gray-500">
              Explore our everyday fine jewelry collections crafted for timeless sparkle.
            </p>
            <Link
              href="/shop"
              className="inline-flex items-center gap-2 px-8 py-3 bg-[#1A1818] hover:bg-black text-white text-xs font-semibold uppercase tracking-wider rounded-xl transition-all shadow-md"
            >
              Discover Fine Jewelry <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Left: Items list */}
            <div className="lg:col-span-8 space-y-4">
              {/* Shipping progress */}
              <div className="bg-[#FDF0F3] p-4 rounded-2xl border border-rose-200 space-y-2">
                <div className="flex items-center justify-between text-xs font-medium text-gray-800">
                  <div className="flex items-center gap-1.5">
                    <Truck className="w-4 h-4 text-[#E9708A]" />
                    {qualifiesFreeShipping ? (
                      <span className="text-[#C94D6A] font-bold">
                        🎉 Free Express Delivery Unlocked!
                      </span>
                    ) : (
                      <span>
                        Add{' '}
                        <strong className="text-[#C94D6A]">
                          {currency === 'INR' ? `₹${remaining.toLocaleString('en-IN')}` : `$${remaining}`}
                        </strong>{' '}
                        more to get Free Express Shipping
                      </span>
                    )}
                  </div>
                  <span className="font-bold text-[#E9708A]">{progress}%</span>
                </div>
                <div className="w-full bg-rose-200/70 h-2 rounded-full overflow-hidden">
                  <div
                    className="bg-[#E9708A] h-full rounded-full transition-all duration-500"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>

              {/* Items Card */}
              <div className="bg-white rounded-3xl p-6 border border-[#EFE9E6] shadow-xs divide-y divide-gray-100">
                {activeCart.map((item) => {
                  const itemPrice = currency === 'INR' ? item.priceINR : item.priceUSD;
                  const giftWrapCost = item.giftWrap ? (currency === 'INR' ? 199 : 3) : 0;
                  const itemTotal = (itemPrice + giftWrapCost) * item.quantity;

                  return (
                    <div key={item.id} className="py-4 first:pt-0 last:pb-0 flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className="relative w-20 h-20 rounded-2xl overflow-hidden bg-gray-50 border border-gray-100 shrink-0">
                          <Image src={item.image} alt={item.productName} fill className="object-cover" />
                        </div>
                        <div className="space-y-1">
                          <Link
                            href={`/product/${item.slug}`}
                            className="text-sm font-medium text-gray-900 hover:text-[#E9708A] transition-colors"
                          >
                            {item.productName}
                          </Link>
                          <div className="flex flex-wrap gap-2 text-[11px] text-gray-500">
                            <span className="bg-gray-100 px-2 py-0.5 rounded">Finish: {item.variantName}</span>
                            {item.size && <span className="bg-gray-100 px-2 py-0.5 rounded">Size: {item.size}</span>}
                            {item.engravingText && (
                              <span className="bg-rose-50 text-[#C94D6A] px-2 py-0.5 rounded font-mono border border-rose-200">
                                Engraved: &ldquo;{item.engravingText}&rdquo;
                              </span>
                            )}
                          </div>
                          {item.giftWrap && (
                            <div className="flex items-center gap-1 text-xs text-emerald-700 font-medium">
                              <Gift className="w-3.5 h-3.5" /> Velvet Gift Box (+{currency === 'INR' ? '₹199' : '$3'})
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Quantity & Item Subtotal */}
                      <div className="flex items-center justify-between sm:justify-end gap-6 w-full sm:w-auto">
                        <div className="flex items-center border border-gray-200 rounded-lg bg-[#FAF7F5]">
                          <button
                            onClick={() => updateQuantity(item.id, -1)}
                            aria-label="Decrease quantity"
                            className="p-1.5 text-gray-500 hover:text-gray-900"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="px-3 text-xs font-bold text-gray-900">{item.quantity}</span>
                          <button
                            onClick={() => updateQuantity(item.id, 1)}
                            disabled={typeof item.maxStock === 'number' && item.quantity >= item.maxStock}
                            aria-label="Increase quantity"
                            className="p-1.5 text-gray-500 hover:text-gray-900 disabled:opacity-40 disabled:cursor-not-allowed"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="text-right">
                          <span className="text-sm font-bold text-gray-900 block">
                            {currency === 'INR' ? `₹${itemTotal.toLocaleString('en-IN')}` : `$${itemTotal}`}
                          </span>
                          <button
                            onClick={() => removeFromCart(item.id)}
                            className="text-xs text-gray-400 hover:text-red-500 flex items-center gap-1 mt-0.5 ml-auto"
                          >
                            <Trash2 className="w-3 h-3" /> Remove
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Right: Order Summary */}
            <div className="lg:col-span-4 space-y-4">
              <div className="bg-white rounded-3xl p-6 border border-[#EFE9E6] shadow-xs space-y-4">
                <h3 className="text-sm font-bold uppercase tracking-wider text-gray-900 pb-2 border-b border-gray-100">
                  Order Summary
                </h3>

                {/* Real-time WooCommerce Coupon Code Field */}
                <CouponBox />

                {/* Breakdown */}
                <div className="space-y-2 text-xs text-gray-600 pt-2 border-t border-gray-100">
                  <div className="flex items-center justify-between">
                    <span>Subtotal</span>
                    <span className="font-semibold text-gray-900">
                      {currency === 'INR' ? `₹${subtotal.toLocaleString('en-IN')}` : `$${subtotal}`}
                    </span>
                  </div>
                  {discountAmount > 0 && appliedCoupon && (
                    <div className="flex items-center justify-between text-[#C94D6A] font-semibold">
                      <span>Discount ({appliedCoupon.code})</span>
                      <span>-{currency === 'INR' ? `₹${discountAmount.toLocaleString('en-IN')}` : `$${discountAmount}`}</span>
                    </div>
                  )}
                  <div className="flex items-center justify-between text-emerald-700">
                    <span>Express Insured Shipping</span>
                    <span>{shippingCost === 0 ? 'FREE' : currency === 'INR' ? `₹${shippingCost}` : `$${shippingCost}`}</span>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-gray-100 text-sm font-bold text-gray-900">
                    <span>Total Amount</span>
                    <span className="text-base text-[#E9708A]">
                      {currency === 'INR' ? `₹${finalTotal.toLocaleString('en-IN')}` : `$${finalTotal}`}
                    </span>
                  </div>
                </div>

                <Link
                  href="/checkout"
                  className="w-full py-4 bg-[#1A1818] hover:bg-black text-white text-xs sm:text-sm font-semibold uppercase tracking-widest rounded-2xl flex items-center justify-center gap-2 shadow-lg transition-all"
                >
                  Proceed to Checkout <ArrowRight className="w-4 h-4" />
                </Link>

                <div className="flex items-center justify-center gap-2 text-[11px] text-gray-400">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <span>100% Insured & Tamper-Evident Packaging</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
