'use client';

import React, { useEffect } from 'react';
import { X, Plus, Minus, Trash2, ShoppingBag, ArrowRight, ShieldCheck, Gift } from 'lucide-react';
import { useStore } from '@/store/useStore';
import Image from 'next/image';
import Link from 'next/link';
import CouponBox from './CouponBox';
import { SITE_CONFIG } from '@/config/site';

export default function CartDrawer() {
  const {
    cart,
    isCartOpen,
    setIsCartOpen,
    removeFromCart,
    updateQuantity,
    getCartTotal,
    getDiscountTotal,
    appliedCoupon,
    storeSettings,
    currency,
    user,
    setIsAuthModalOpen,
  } = useStore();

  const totals = getCartTotal();
  const discounts = getDiscountTotal();
  const activeCart = user ? cart : [];
  const shippingRule = currency === 'USD' ? storeSettings?.shipping.US : storeSettings?.shipping.IN;
  const threshold =
    shippingRule?.freeThreshold !== undefined && shippingRule.freeThreshold !== null
      ? shippingRule.freeThreshold
      : currency === 'INR'
      ? SITE_CONFIG.shipping.freeThresholdINR
      : SITE_CONFIG.shipping.freeThresholdUSD;
  const flatShipping =
    shippingRule?.flatRate ?? (currency === 'INR' ? SITE_CONFIG.shipping.flatRateINR : SITE_CONFIG.shipping.flatRateUSD);

  const subtotal = currency === 'INR' ? totals.inr : totals.usd;
  const discountAmount = currency === 'INR' ? discounts.inr : discounts.usd;
  const discountedSubtotal = Math.max(0, subtotal - discountAmount);
  const qualifiesFreeShipping =
    Boolean(appliedCoupon?.freeShipping) ||
    discountedSubtotal >= threshold;
  const shippingCost = qualifiesFreeShipping ? 0 : flatShipping;
  const grandTotal = discountedSubtotal + shippingCost;
  const progressPercent = appliedCoupon?.freeShipping || threshold === 0
    ? 100
    : Math.min(100, Math.round((discountedSubtotal / threshold) * 100));
  const remaining = appliedCoupon?.freeShipping ? 0 : Math.max(0, threshold - discountedSubtotal);

  useEffect(() => {
    if (isCartOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
  }, [isCartOpen]);

  if (!isCartOpen) return null;

  return (
    <div className="fixed inset-0 z-[120] flex justify-end">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity duration-300"
        onClick={() => setIsCartOpen(false)}
      />

      {/* Drawer Container */}
      <aside aria-label="Shopping Cart Drawer" className="relative w-full max-w-md bg-white h-full shadow-2xl flex flex-col z-10 animate-slideLeft">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-gray-100 flex items-center justify-between bg-[#FAF7F5]">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-[#E9708A]" />
            <h2 className="text-base sm:text-lg font-serif font-bold text-gray-900">
              Shopping Cart ({activeCart.reduce((t, i) => t + i.quantity, 0)})
            </h2>
          </div>
          <button
            onClick={() => setIsCartOpen(false)}
            aria-label="Close cart drawer"
            className="p-2 rounded-full hover:bg-gray-200/60 text-gray-500 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Free Shipping Progress Indicator */}
        {user && (
        <div className="bg-[#FDF0F3] p-3.5 border-b border-[#F5D5DD]">
          <div className="flex items-center justify-between text-xs font-medium text-gray-800 mb-1.5">
            <span>
              {remaining === 0 ? (
                <span className="text-[#C94D6A] font-semibold flex items-center gap-1">
                  🎉 Congratulations! Free Express Shipping unlocked
                </span>
              ) : (
                <span>
                  Add{' '}
                  <strong className="text-[#C94D6A]">
                    {currency === 'INR' ? `₹${remaining.toLocaleString('en-IN')}` : `$${remaining}`}
                  </strong>{' '}
                  more for Free Express Shipping
                </span>
              )}
            </span>
            <span className="text-[11px] font-bold text-[#E9708A]">{progressPercent}%</span>
          </div>
          <div className="w-full bg-rose-200/60 h-1.5 rounded-full overflow-hidden">
            <div
              className="bg-[#E9708A] h-full rounded-full transition-all duration-500"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
        )}

        {/* Cart Item List */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {!user ? (
            <div className="py-16 text-center space-y-4">
              <div className="w-16 h-16 rounded-full bg-[#FDF0F3] flex items-center justify-center mx-auto text-[#E9708A]">
                <ShoppingBag className="w-8 h-8 stroke-1" />
              </div>
              <p className="text-base font-serif text-gray-900 font-semibold">Sign in to view your cart</p>
              <p className="text-xs text-gray-500 max-w-xs mx-auto">
                Your jewelry box is saved securely to your account so your selected pieces stay until you remove them.
              </p>
              <div className="pt-2 flex flex-col gap-2 items-center">
                <button
                  type="button"
                  onClick={() => {
                    setIsCartOpen(false);
                    setIsAuthModalOpen(true, 'login');
                  }}
                  className="w-full max-w-xs py-3 px-4 bg-[#1A1818] hover:bg-black text-white text-xs font-bold uppercase tracking-wider rounded-lg transition-colors shadow-sm cursor-pointer"
                >
                  Sign In / Create Account
                </button>
                <Link
                  href="/shop"
                  onClick={() => setIsCartOpen(false)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#E9708A] hover:underline pt-1"
                >
                  Continue Browsing <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          ) : activeCart.length === 0 ? (
            <div className="py-16 text-center space-y-4">
              <div className="w-16 h-16 rounded-full bg-[#FAF7F5] flex items-center justify-center mx-auto text-gray-400">
                <ShoppingBag className="w-8 h-8 stroke-1 text-gray-300" />
              </div>
              <p className="text-base font-serif text-gray-800 font-medium">Your jewelry box is empty</p>
              <p className="text-xs text-gray-500 max-w-xs mx-auto">
                Explore our everyday fine jewelry collections crafted for timeless sparkle.
              </p>
              <div className="pt-2 flex flex-col gap-2 items-center">
                <Link
                  href="/shop"
                  onClick={() => setIsCartOpen(false)}
                  className="inline-flex items-center gap-2 px-6 py-3 bg-[#1A1818] text-white text-xs font-semibold uppercase tracking-wider rounded-lg hover:bg-black transition-colors"
                >
                  Browse Shop <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          ) : (
            activeCart.map((item) => {
              const itemPrice = currency === 'INR' ? item.priceINR : item.priceUSD;
              const giftWrapCost = item.giftWrap ? (currency === 'INR' ? 199 : 3) : 0;
              const totalPrice = (itemPrice + giftWrapCost) * item.quantity;

              return (
                <div
                  key={item.id}
                  className="flex gap-3.5 p-3 rounded-xl border border-gray-100 bg-[#FAF7F5]/50 hover:bg-[#FAF7F5] transition-colors"
                >
                  {/* Thumbnail */}
                  <div className="relative w-20 h-20 rounded-lg overflow-hidden bg-white shrink-0 border border-gray-200/50">
                    <Image src={item.image} alt={item.productName} fill className="object-cover" />
                  </div>

                  {/* Details */}
                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          href={`/product/${item.slug}`}
                          onClick={() => setIsCartOpen(false)}
                          className="text-sm font-medium text-gray-900 line-clamp-1 hover:text-[#E9708A] transition-colors"
                        >
                          {item.productName}
                        </Link>
                        <button
                          onClick={() => removeFromCart(item.id)}
                          aria-label={`Remove ${item.productName} from cart`}
                          className="text-gray-400 hover:text-red-500 p-0.5 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {/* Variant & Customizations tags */}
                      <div className="flex flex-wrap gap-1.5 mt-1 text-[11px] text-gray-500">
                        <span className="px-1.5 py-0.5 bg-white rounded border border-gray-200/80">
                          {item.variantName}
                        </span>
                        {item.size && (
                          <span className="px-1.5 py-0.5 bg-white rounded border border-gray-200/80">
                            {item.size}
                          </span>
                        )}
                        {item.engravingText && (
                          <span className="px-1.5 py-0.5 bg-rose-50 text-[#C94D6A] font-mono rounded border border-rose-200">
                            Engraving: &ldquo;{item.engravingText}&rdquo;
                          </span>
                        )}
                      </div>

                      {item.giftWrap && (
                        <div className="flex items-center gap-1 text-[11px] text-emerald-700 mt-1 font-medium">
                          <Gift className="w-3 h-3" /> Velvet Gift Box (+{currency === 'INR' ? '₹199' : '$3'})
                        </div>
                      )}
                    </div>

                    {/* Price and Quantity buttons */}
                    <div className="flex items-center justify-between mt-2 pt-1 border-t border-gray-100">
                      <div className="flex items-center border border-gray-200 rounded-md bg-white">
                        <button
                          onClick={() => updateQuantity(item.id, -1)}
                          aria-label="Decrease quantity"
                          className="p-1 text-gray-500 hover:text-gray-900 transition-colors"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="px-2 text-xs font-semibold text-gray-800">
                          {item.quantity}
                        </span>
                        <button
                          onClick={() => updateQuantity(item.id, 1)}
                          disabled={typeof item.maxStock === 'number' && item.quantity >= item.maxStock}
                          aria-label="Increase quantity"
                          className="p-1 text-gray-500 hover:text-gray-900 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      <span className="text-sm font-bold text-gray-900">
                        {currency === 'INR' ? `₹${totalPrice.toLocaleString('en-IN')}` : `$${totalPrice}`}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer / Checkout CTA */}
        {user && activeCart.length > 0 && (
          <div className="p-4 sm:p-5 border-t border-gray-100 bg-[#FAF7F5] space-y-3">
            <CouponBox compact />

            <div className="space-y-1.5 text-xs text-gray-600 pt-2 border-t border-gray-200/60">
              <div className="flex items-center justify-between">
                <span>Subtotal</span>
                <span className="font-semibold text-gray-900">
                  {currency === 'INR'
                    ? `₹${subtotal.toLocaleString('en-IN')}`
                    : `$${subtotal}`}
                </span>
              </div>
              {discountAmount > 0 && appliedCoupon && (
                <div className="flex items-center justify-between text-[#C94D6A] font-semibold">
                  <span>Coupon ({appliedCoupon.code})</span>
                  <span>
                    -{currency === 'INR' ? `₹${discountAmount.toLocaleString('en-IN')}` : `$${discountAmount}`}
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between text-emerald-700">
                <span>Shipping</span>
                <span>{shippingCost === 0 ? 'FREE' : currency === 'INR' ? `₹${shippingCost}` : `$${shippingCost}`}</span>
              </div>
              <div className="flex items-center justify-between pt-1.5 border-t border-gray-200/60 text-sm font-bold text-gray-900">
                <span>Total</span>
                <span className="text-[#E9708A]">
                  {currency === 'INR'
                    ? `₹${grandTotal.toLocaleString('en-IN')}`
                    : `$${grandTotal}`}
                </span>
              </div>
              <div className="flex items-center justify-between text-[11px] text-gray-400">
                <span>Inclusive of applicable taxes</span>
                <span>7-Day Returns</span>
              </div>
            </div>

            <Link
              href={user ? '/checkout' : '#'}
              onClick={(e) => {
                if (!user) {
                  e.preventDefault();
                  setIsCartOpen(false);
                  setIsAuthModalOpen(true, 'login');
                } else {
                  setIsCartOpen(false);
                }
              }}
              className="w-full flex items-center justify-center gap-2 py-3.5 px-4 bg-[#1A1818] hover:bg-black text-white text-xs sm:text-sm font-semibold uppercase tracking-widest rounded-xl transition-all shadow-lg hover:shadow-xl group"
            >
              {user ? 'Proceed to Secure Checkout' : '⚡ Sign In / Register to Checkout'}
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </Link>

            <div className="flex items-center justify-center gap-2 text-[11px] text-gray-500 pt-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>256-Bit Encrypted Checkout (Razorpay / Stripe)</span>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
