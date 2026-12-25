'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import confetti from 'canvas-confetti';
import {
  ShieldCheck,
  CheckCircle,
  CreditCard,
  Lock,
  ArrowRight,
  Sparkles,
  ShoppingBag,
  Home,
  Building2,
  Edit3,
  Check,
  Phone,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import { useStore } from '@/store/useStore';
import CouponBox from '@/components/CouponBox';
import { SITE_CONFIG } from '@/config/site';

declare global {
  interface Window {
    Razorpay: any;
  }
}

const loadRazorpayScript = (): Promise<boolean> => {
  return new Promise((resolve) => {
    if (typeof window === 'undefined') return resolve(false);
    if (window.Razorpay) return resolve(true);

    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
};

const INDIAN_STATES = [
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chhattisgarh',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
  'Delhi',
  'Chandigarh',
  'Jammu and Kashmir',
  'Ladakh',
  'Puducherry',
];

export default function CheckoutPage() {
  const { cart, clearCart, getCartTotal, getDiscountTotal, appliedCoupon, storeSettings, currency, user, authChecked, isCartLoading, savedAddress, setSavedAddress, setIsAuthModalOpen } = useStore();
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    alternatePhone: '',
    pincode: '',
    houseNo: '',
    streetAddress: '',
    landmark: '',
    city: '',
    state: 'Telangana',
    addressType: 'Home' as 'Home' | 'Work',
    saveAddress: true,
    paymentMethod: currency === 'INR' ? 'upi' : 'stripe',
  });

  const [isEditingSavedAddress, setIsEditingSavedAddress] = useState(false);
  const [isEditingPaymentPhone, setIsEditingPaymentPhone] = useState(false);
  const [paymentPhoneDraft, setPaymentPhoneDraft] = useState('');
  const [paymentPhoneError, setPaymentPhoneError] = useState<string | null>(null);

  React.useEffect(() => {
    // 1. Prefill from savedAddress in Zustand / LocalStorage if present
    if (savedAddress) {
      setFormData((prev) => ({
        ...prev,
        firstName: savedAddress.firstName || prev.firstName,
        lastName: savedAddress.lastName || prev.lastName,
        email: savedAddress.email || prev.email,
        phone: savedAddress.phone || prev.phone,
        alternatePhone: savedAddress.alternatePhone || prev.alternatePhone,
        pincode: savedAddress.pincode || savedAddress.postcode || prev.pincode,
        houseNo: savedAddress.houseNo || prev.houseNo,
        streetAddress: savedAddress.streetAddress || savedAddress.address1 || prev.streetAddress,
        landmark: savedAddress.landmark || prev.landmark,
        city: savedAddress.city || prev.city,
        state: savedAddress.state || prev.state,
        addressType: savedAddress.addressType || 'Home',
      }));
    } else if (user) {
      // 2. Or prefill from logged-in user profile
      setFormData((prev) => ({
        ...prev,
        firstName: user.firstName || prev.firstName,
        lastName: user.lastName || prev.lastName,
        email: user.email || prev.email,
        phone: user.shipping?.phone || user.billing?.phone || prev.phone,
        pincode: user.shipping?.pincode || user.shipping?.postcode || prev.pincode,
        houseNo: user.shipping?.houseNo || '',
        streetAddress: user.shipping?.streetAddress || user.shipping?.address1 || prev.streetAddress,
        city: user.shipping?.city || prev.city,
        state: user.shipping?.state || prev.state,
      }));
    } else if (!user) {
      setFormData({
        firstName: '',
        lastName: '',
        email: '',
        phone: '',
        alternatePhone: '',
        pincode: '',
        houseNo: '',
        streetAddress: '',
        landmark: '',
        city: '',
        state: 'Telangana',
        addressType: 'Home',
        saveAddress: true,
        paymentMethod: currency === 'INR' ? 'upi' : 'stripe',
      });
    }
  }, [user, savedAddress, currency]);

  const [isProcessing, setIsProcessing] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const isSubmittingRef = React.useRef(false);
  const [orderComplete, setOrderComplete] = useState(false);
  const [orderId, setOrderId] = useState('');
  const [confirmedSummary, setConfirmedSummary] = useState<{
    total: number;
    subtotal: number;
    discount: number;
    couponCode?: string;
    shippingCost: number;
    items: typeof cart;
    isCod: boolean;
    city: string;
    pincode: string;
    address: string;
  } | null>(null);

  const totals = getCartTotal();
  const discounts = getDiscountTotal();
  const subtotal = currency === 'INR' ? totals.inr : totals.usd;
  const discountAmount = currency === 'INR' ? discounts.inr : discounts.usd;
  const discountedSubtotal = Math.max(0, subtotal - discountAmount);

  const shippingRule = currency === 'USD' ? storeSettings?.shipping.US : storeSettings?.shipping.IN;
  const freeThreshold =
    shippingRule?.freeThreshold !== undefined && shippingRule.freeThreshold !== null
      ? shippingRule.freeThreshold
      : currency === 'INR'
      ? SITE_CONFIG.shipping.freeThresholdINR
      : SITE_CONFIG.shipping.freeThresholdUSD;
  const flatShipping =
    shippingRule?.flatRate ?? (currency === 'INR' ? SITE_CONFIG.shipping.flatRateINR : SITE_CONFIG.shipping.flatRateUSD);
  const isFreeShipping =
    Boolean(appliedCoupon?.freeShipping) ||
    discountedSubtotal >= freeThreshold;
  const shippingCost = isFreeShipping ? 0 : flatShipping;

  // Dynamic tax calculation synced from WooCommerce Tax Settings
  const taxRatePercent = storeSettings?.tax.enabled
    ? currency === 'USD'
      ? storeSettings.tax.usRatePercent
      : storeSettings.tax.inRatePercent
    : 0;
  const taxExclusive = Boolean(storeSettings?.tax.enabled && !storeSettings?.tax.pricesIncludeTax && taxRatePercent > 0);
  const taxAmount = taxExclusive ? Math.round((discountedSubtotal * taxRatePercent) / 100) : 0;
  const grandTotal = discountedSubtotal + shippingCost + taxAmount;

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target as HTMLInputElement;
    if (type === 'checkbox') {
      setFormData({ ...formData, [name]: (e.target as HTMLInputElement).checked });
    } else {
      setFormData({ ...formData, [name]: value });
    }
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmittingRef.current) return;
    setCheckoutError(null);

    // Authentication Guard
    if (!user) {
      setIsAuthModalOpen(true, 'login');
      return;
    }

    // Validate email, phone, and postal code (India vs US)
    const emailTrim = formData.email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailTrim)) {
      setCheckoutError('Please enter a valid email address for order confirmation.');
      return;
    }
    const phoneDigits = formData.phone.replace(/\D/g, '');
    if (phoneDigits.length !== 10) {
      setCheckoutError('Please enter a valid 10-digit mobile number.');
      return;
    }
    const zipTrim = formData.pincode.trim();
    if (currency === 'INR' && !/^\d{6}$/.test(zipTrim)) {
      setCheckoutError('Please enter a valid 6-digit Indian PIN code.');
      return;
    }
    if (currency === 'USD' && !/^\d{5}(-\d{4})?$/.test(zipTrim)) {
      setCheckoutError('Please enter a valid 5-digit US ZIP code.');
      return;
    }

    isSubmittingRef.current = true;
    setIsProcessing(true);

    const fullAddressLine1 = `${formData.houseNo ? `${formData.houseNo}, ` : ''}${formData.streetAddress}`.trim();
    const fullAddressLine2 = `${formData.landmark ? `Near ${formData.landmark}` : ''} ${formData.addressType ? `(${formData.addressType})` : ''}`.trim();
    const finalFormattedAddress = `${fullAddressLine1}${fullAddressLine2 ? `, ${fullAddressLine2}` : ''}`;

    const shippingAddressPayload = {
      firstName: formData.firstName,
      lastName: formData.lastName,
      address1: finalFormattedAddress || formData.streetAddress || 'Main Street, Landmark',
      address2: fullAddressLine2,
      houseNo: formData.houseNo,
      streetAddress: formData.streetAddress,
      landmark: formData.landmark,
      addressType: formData.addressType,
      city: formData.city || 'Hyderabad',
      state: formData.state || 'Telangana',
      postcode: formData.pincode || '500046',
      pincode: formData.pincode || '500046',
      phone: formData.phone,
      alternatePhone: formData.alternatePhone,
      email: formData.email,
      country: currency === 'INR' ? 'India' : 'United States',
    };

    // Save to user storage if checkbox is checked
    if (formData.saveAddress) {
      setSavedAddress(shippingAddressPayload);
    }

    const orderPayload = {
      customerName: `${formData.firstName} ${formData.lastName}`.trim(),
      customerEmail: formData.email,
      items: cart,
      shippingAddress: shippingAddressPayload,
      subtotal,
      discount: discountAmount,
      couponCode: appliedCoupon?.code || undefined,
      shippingCost,
      total: grandTotal,
      currency,
      paymentMethod: formData.paymentMethod,
    };

    // Save full snapshot of order summary for success screen before cart is cleared
    const summarySnapshot = {
      total: grandTotal,
      subtotal,
      discount: discountAmount,
      couponCode: appliedCoupon?.code || undefined,
      shippingCost,
      items: [...cart],
      isCod: formData.paymentMethod === 'cod',
      city: formData.city,
      pincode: formData.pincode,
      address: finalFormattedAddress,
    };

    // Razorpay Flow for INR online payments (UPI, Cards, Netbanking) when payable amount > 0
    if (currency === 'INR' && formData.paymentMethod !== 'cod' && grandTotal > 0) {
      try {
        const orderRes = await fetch('/api/razorpay/create-order', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            amountINR: grandTotal,
            receipt: `rcpt_${Date.now()}`,
            items: cart,
          }),
        });

        const orderData = await orderRes.json();
        if (!orderRes.ok) {
          isSubmittingRef.current = false;
          setIsProcessing(false);
          setCheckoutError(orderData.error || 'Unable to start payment. Please check your cart items and try again.');
          return;
        }
        const isLoaded = await loadRazorpayScript();

        if (isLoaded && window.Razorpay && orderData.key && orderData.key !== 'rzp_test_simulated') {
          const cleanContact = formData.phone.replace(/\D/g, '').slice(-10);
          const options = {
            key: orderData.key,
            amount: orderData.amount,
            currency: orderData.currency || 'INR',
            name: 'NIHI STUDIO',
            description: 'Everyday Fine Jewelry',
            image: 'https://www.nihistudio.com/logo.png',
            order_id: orderData.orderId,
            remember_customer: false,
            prefill: {
              name: `${formData.firstName} ${formData.lastName}`.trim(),
              email: formData.email.trim(),
              contact: cleanContact,
            },
            readonly: {
              email: false,
              contact: false,
              name: false,
            },
            config: {
              display: {
                preferences: {
                  show_default_blocks: true,
                },
              },
            },
            theme: {
              color: '#E9708A',
            },
            handler: async function (response: any) {
              try {
                const verifyRes = await fetch('/api/razorpay/verify-payment', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    razorpay_order_id: response.razorpay_order_id,
                    razorpay_payment_id: response.razorpay_payment_id,
                    razorpay_signature: response.razorpay_signature,
                    orderDetails: orderPayload,
                  }),
                });

                const verifyData = await verifyRes.json();
                if (!verifyRes.ok || !verifyData.success) {
                  setCheckoutError(
                    verifyData.error ||
                      'Payment was received, but we could not verify the order. Please contact care@nihistudio.com with your payment ID.'
                  );
                  isSubmittingRef.current = false;
                  setIsProcessing(false);
                  return;
                }

                setOrderId(verifyData.orderId);
                setConfirmedSummary(summarySnapshot);
                isSubmittingRef.current = false;
                setIsProcessing(false);
                setOrderComplete(true);
                clearCart();

                confetti({
                  particleCount: 120,
                  spread: 70,
                  origin: { y: 0.6 },
                  colors: ['#E9708A', '#D4AF37', '#FAF7F5', '#1A1818'],
                });
              } catch {
                setCheckoutError(
                  'Network error while confirming your payment. Please check your email or contact care@nihistudio.com before retrying.'
                );
                isSubmittingRef.current = false;
                setIsProcessing(false);
              }
            },
            modal: {
              ondismiss: function () {
                isSubmittingRef.current = false;
                setIsProcessing(false);
                setCheckoutError('Payment was cancelled before completion. Your cart items are safely saved — you can retry whenever ready.');
              },
            },
          };

          const razorpayInstance = new window.Razorpay(options);
          razorpayInstance.on('payment.failed', function (resp: any) {
            isSubmittingRef.current = false;
            setIsProcessing(false);
            const reason = resp?.error?.description || 'Your payment could not be completed.';
            setCheckoutError(`Payment failed: ${reason} Please try again or choose Cash on Delivery.`);
          });
          razorpayInstance.open();
          return;
        }
      } catch (err) {
        console.warn('Razorpay checkout initialization note:', err);
        isSubmittingRef.current = false;
        setIsProcessing(false);
        setCheckoutError('Unable to launch the payment gateway right now. Please try again or choose Cash on Delivery.');
        return;
      }
    }

    // Standard / COD / USD Order Flow
    try {
      const res = await fetch('/api/orders/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(orderPayload),
      });

      const data = await res.json();
      if (!res.ok || !data.success || !data.orderId) {
        setCheckoutError(data.error || 'Could not place your order right now. Please try again.');
        isSubmittingRef.current = false;
        setIsProcessing(false);
        return;
      }

      setOrderId(data.orderId);
      setConfirmedSummary(summarySnapshot);
      isSubmittingRef.current = false;
      setIsProcessing(false);
      setOrderComplete(true);
      clearCart();

      confetti({
        particleCount: 120,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#E9708A', '#D4AF37', '#FAF7F5', '#1A1818'],
      });
    } catch {
      isSubmittingRef.current = false;
      setIsProcessing(false);
      setCheckoutError('Network error while placing your order. Please check your connection and try again.');
    }
  };

  if (orderComplete) {
    const finalTotal = confirmedSummary?.total || grandTotal || 0;

    return (
      <div className="bg-[#FAF7F5]/40 min-h-screen py-12 px-4">
        <div className="max-w-xl mx-auto bg-white rounded-3xl p-6 sm:p-10 border border-[#EFE9E6] shadow-xl text-center space-y-6 animate-scaleUp">
          <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-[#FDF0F3] text-[#E9708A] flex items-center justify-center mx-auto shadow-inner">
            <CheckCircle className="w-8 h-8 sm:w-10 sm:h-10" />
          </div>

          <div className="space-y-2">
            <span className="text-[11px] sm:text-xs font-bold uppercase tracking-widest text-[#D4AF37] block">
              {confirmedSummary?.isCod ? '💵 Cash on Delivery Confirmed' : '✨ Order Confirmed & Certified'}
            </span>
            <h1 className="text-2xl sm:text-3xl font-serif font-bold text-gray-900">
              Thank You, {formData.firstName || 'Valued Patron'}!
            </h1>
            <p className="text-xs sm:text-sm text-gray-500 max-w-md mx-auto">
              Your order <strong className="text-gray-900 font-mono">#{orderId}</strong> has been received and is being carefully inspected and velvet-packed for dispatch.
            </p>
          </div>

          {/* Itemized Order Details */}
          {confirmedSummary?.items && confirmedSummary.items.length > 0 && (
            <div className="rounded-2xl border border-gray-100 bg-[#FAF7F5]/60 p-4 text-left space-y-2.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-gray-500 border-b border-gray-200/60 pb-1.5">
                Ordered Items ({confirmedSummary.items.length})
              </p>
              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {confirmedSummary.items.map((item, idx) => (
                  <div key={idx} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2.5 min-w-0">
                      {item.image && (
                        <div className="relative w-9 h-9 rounded-lg overflow-hidden shrink-0 border border-gray-200">
                          <Image src={item.image} alt={item.productName} fill className="object-cover" />
                        </div>
                      )}
                      <div className="truncate">
                        <p className="font-semibold text-gray-900 truncate">{item.productName}</p>
                        <p className="text-[10px] text-gray-500">{item.variantName} {item.size ? `• ${item.size}` : ''} × {item.quantity}</p>
                      </div>
                    </div>
                    <span className="font-bold text-gray-900 shrink-0 ml-2">
                      {currency === 'INR'
                        ? `₹${(item.priceINR * item.quantity).toLocaleString('en-IN')}`
                        : `$${item.priceUSD * item.quantity}`}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Delivery & Payment Invoice Info */}
          <div className="p-5 rounded-2xl bg-[#FAF7F5] border border-gray-200/80 text-left space-y-3 text-xs text-gray-700">
            <div className="flex justify-between">
              <span className="text-gray-500">Estimated Dispatch:</span>
              <span className="font-semibold text-gray-900">24–48 Business Hours (Shiprocket Express)</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Delivery Address:</span>
              <span className="font-semibold text-gray-900 text-right max-w-[260px] truncate">
                {confirmedSummary?.address || `${formData.city}, ${formData.pincode}`}
              </span>
            </div>
            {confirmedSummary && confirmedSummary.discount > 0 && confirmedSummary.couponCode && (
              <div className="flex justify-between text-[#C94D6A] font-semibold">
                <span>Coupon Applied ({confirmedSummary.couponCode}):</span>
                <span>
                  -{currency === 'INR'
                    ? `₹${confirmedSummary.discount.toLocaleString('en-IN')}`
                    : `$${confirmedSummary.discount}`}
                </span>
              </div>
            )}
            <div className="flex justify-between items-center pt-2.5 border-t border-gray-200/60">
              <div>
                <span className="text-gray-600 font-medium block">
                  {confirmedSummary?.isCod ? 'Total Payable on Delivery (COD):' : 'Amount Paid Online:'}
                </span>
                {confirmedSummary?.isCod ? (
                  <span className="text-[10px] text-amber-800 bg-amber-100 font-semibold px-2 py-0.5 rounded-full inline-block mt-0.5">
                    Pay Cash / UPI at Doorstep
                  </span>
                ) : (
                  <span className="text-[10px] text-emerald-800 bg-emerald-100 font-semibold px-2 py-0.5 rounded-full inline-block mt-0.5">
                    Verified Online Payment
                  </span>
                )}
              </div>
              <span className="font-extrabold text-[#E9708A] text-lg">
                {currency === 'INR' ? `₹${finalTotal.toLocaleString('en-IN')}` : `$${finalTotal}`}
              </span>
            </div>
          </div>

          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              href="/track-order"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 bg-[#FAF7F5] hover:bg-[#FDF0F3] text-[#1A1818] border border-[#EFE9E6] text-xs font-semibold uppercase tracking-widest rounded-xl transition-all"
            >
              Track Order
            </Link>
            <Link
              href="/"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3.5 bg-[#1A1818] hover:bg-black text-white text-xs font-semibold uppercase tracking-widest rounded-xl transition-all shadow-md"
            >
              Continue Shopping <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const activeCart = user ? cart : [];
  if (!authChecked || isCartLoading) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center p-4 text-center space-y-3">
        <div className="w-7 h-7 border-2 border-[#E9708A] border-t-transparent rounded-full animate-spin" />
        <p className="text-xs text-gray-500">Loading your saved cart...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center p-4 text-center">
        <Lock className="w-12 h-12 text-[#E9708A] mb-3" />
        <h2 className="text-xl font-serif font-semibold text-gray-900">Sign in to proceed to checkout</h2>
        <p className="text-xs text-gray-500 mt-1 mb-5 max-w-sm">
          Sign in or create an account to view your saved jewelry box and complete your order securely.
        </p>
        <button
          type="button"
          onClick={() => setIsAuthModalOpen(true, 'login')}
          className="px-7 py-3 bg-[#1A1818] hover:bg-black text-white text-xs font-bold uppercase tracking-wider rounded-xl transition-all shadow-md mb-3 cursor-pointer"
        >
          Sign In / Register
        </button>
        <Link href="/shop" className="text-xs font-bold text-gray-500 uppercase tracking-wider hover:underline">
          Or Browse Shop Collection
        </Link>
      </div>
    );
  }

  if (activeCart.length === 0) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center p-4 text-center">
        <ShoppingBag className="w-12 h-12 text-gray-300 mb-3" />
        <h2 className="text-xl font-serif font-semibold text-gray-800">Your shopping box is empty</h2>
        <p className="text-xs text-gray-500 mt-1 mb-5 max-w-sm">
          Explore our everyday jewelry collections to add pieces to your order.
        </p>
        <Link
          href="/shop"
          className="px-7 py-3 bg-[#1A1818] hover:bg-black text-white text-xs font-bold uppercase tracking-wider rounded-xl transition-all shadow-md"
        >
          Browse Shop Collection
        </Link>
      </div>
    );
  }

  const hasSavedAddress = Boolean(savedAddress && savedAddress.streetAddress && savedAddress.city);

  return (
    <div className="bg-[#FAF7F5]/40 min-h-screen py-8 sm:py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mx-auto text-center mb-8">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white text-gray-700 text-xs font-semibold uppercase tracking-widest border border-gray-200 mb-2">
            <Lock className="w-3 h-3 text-emerald-600" /> 256-Bit Encrypted Secure Checkout
          </div>
          <h1 className="text-2xl sm:text-3xl font-serif font-bold text-gray-900">
            Express Checkout
          </h1>
        </div>

        <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left: Customer Information & Payment Method */}
          <div className="lg:col-span-7 space-y-6">
            {/* Flipkart-Style Step 1: Customer Authentication Box */}
            <div className={`p-6 sm:p-7 rounded-3xl border shadow-xs transition-all ${
              user ? 'bg-white border-[#EFE9E6]' : 'bg-[#FDF0F3] border-[#E9708A]'
            }`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className={`w-7 h-7 rounded-full text-xs font-bold flex items-center justify-center ${
                    user ? 'bg-emerald-600 text-white' : 'bg-[#E9708A] text-white animate-pulse'
                  }`}>
                    {user ? '✓' : '1'}
                  </div>
                  <div>
                    <h2 className="text-sm font-bold uppercase tracking-wider text-gray-900 flex items-center gap-2">
                      {user ? `Logged In as ${user.firstName || user.email}` : 'Sign In Required to Place Order'}
                    </h2>
                    <p className="text-xs text-gray-500">
                      {user ? user.email : 'Sign in to sync your cart, address, and individual order history.'}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setIsAuthModalOpen(true, 'login')}
                  className={`px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all shadow-sm ${
                    user
                      ? 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      : 'bg-[#E9708A] hover:bg-[#d45d77] text-white'
                  }`}
                >
                  {user ? 'Switch Account' : '⚡ Sign In / Register'}
                </button>
              </div>
            </div>

            {/* Delivery Address Section */}
            <div className="bg-white p-6 sm:p-8 rounded-3xl border border-[#EFE9E6] shadow-xs space-y-5">
              <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-full bg-[#1A1818] text-white text-xs font-bold flex items-center justify-center">
                    2
                  </div>
                  <h2 className="text-sm font-bold uppercase tracking-wider text-gray-900">
                    Delivery Address
                  </h2>
                </div>
                {hasSavedAddress && !isEditingSavedAddress && (
                  <button
                    type="button"
                    onClick={() => setIsEditingSavedAddress(true)}
                    className="text-xs font-semibold text-[#E9708A] hover:text-[#d45d77] flex items-center gap-1 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" /> Edit / Change
                  </button>
                )}
              </div>

              {/* Flipkart-Style Saved Address Card if available and not in editing mode */}
              {hasSavedAddress && !isEditingSavedAddress ? (
                <div className="p-4 sm:p-5 rounded-2xl border-2 border-[#E9708A] bg-[#FDF0F3]/30 space-y-3 relative transition-all">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-gray-900 text-sm">
                        {formData.firstName} {formData.lastName}
                      </span>
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 bg-gray-900 text-white rounded-md">
                        {formData.addressType || 'Home'}
                      </span>
                    </div>
                    <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full flex items-center gap-1">
                      <Check className="w-3 h-3" /> Selected Address
                    </span>
                  </div>

                  <p className="text-xs text-gray-700 leading-relaxed">
                    {formData.houseNo ? `${formData.houseNo}, ` : ''}{formData.streetAddress}
                    {formData.landmark ? `, Near ${formData.landmark}` : ''}
                    , {formData.city}, {formData.state} - <strong className="font-mono">{formData.pincode}</strong>
                  </p>

                  <div className="flex flex-wrap items-center gap-4 text-xs text-gray-600 pt-1">
                    <span className="flex items-center gap-1 font-medium">
                      <Phone className="w-3.5 h-3.5 text-gray-400" /> +91 {formData.phone}
                    </span>
                    {formData.alternatePhone && (
                      <span className="text-gray-500">
                        Alt: +91 {formData.alternatePhone}
                      </span>
                    )}
                    <span className="text-gray-500">
                      📧 {formData.email}
                    </span>
                  </div>

                  <div className="pt-2 flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setIsEditingSavedAddress(true)}
                      className="text-xs font-semibold text-gray-700 hover:text-black underline cursor-pointer"
                    >
                      + Add New or Modify Address
                    </button>
                  </div>
                </div>
              ) : (
                /* Full Flipkart-Style Address Form */
                <div className="space-y-4">
                  {hasSavedAddress && isEditingSavedAddress && (
                    <div className="flex items-center justify-between pb-1">
                      <span className="text-xs font-semibold text-gray-500">Editing delivery details:</span>
                      <button
                        type="button"
                        onClick={() => setIsEditingSavedAddress(false)}
                        className="text-xs text-[#E9708A] hover:underline"
                      >
                        Cancel & Use Saved
                      </button>
                    </div>
                  )}

                  {/* Section: Recipient Contact */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="text-xs font-medium text-gray-700 block mb-1">
                        First Name <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        name="firstName"
                        required
                        value={formData.firstName}
                        onChange={handleInputChange}
                        placeholder="e.g. Ananya"
                        className="w-full px-3.5 py-2.5 bg-[#FAF7F5] border border-gray-200 rounded-xl text-xs text-gray-900 focus:outline-none focus:border-[#E9708A] focus:bg-white transition-all"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-gray-700 block mb-1">
                        Last Name <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        name="lastName"
                        required
                        value={formData.lastName}
                        onChange={handleInputChange}
                        placeholder="e.g. Sharma"
                        className="w-full px-3.5 py-2.5 bg-[#FAF7F5] border border-gray-200 rounded-xl text-xs text-gray-900 focus:outline-none focus:border-[#E9708A] focus:bg-white transition-all"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-gray-700 block mb-1">
                        10-Digit Mobile Number <span className="text-red-500">*</span>
                      </label>
                      <div className="relative">
                        <span className="absolute left-3 top-2.5 text-xs font-semibold text-gray-500">+91</span>
                        <input
                          type="tel"
                          name="phone"
                          required
                          maxLength={10}
                          pattern="[0-9]{10}"
                          value={formData.phone}
                          onChange={handleInputChange}
                          placeholder="9876543210"
                          className="w-full pl-11 pr-3.5 py-2.5 bg-[#FAF7F5] border border-gray-200 rounded-xl text-xs text-gray-900 focus:outline-none focus:border-[#E9708A] focus:bg-white transition-all font-mono"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="text-xs font-medium text-gray-700 block mb-1">
                        Alternate Mobile <span className="text-gray-400 font-normal">(Optional for delivery)</span>
                      </label>
                      <div className="relative">
                        <span className="absolute left-3 top-2.5 text-xs font-semibold text-gray-500">+91</span>
                        <input
                          type="tel"
                          name="alternatePhone"
                          maxLength={10}
                          value={formData.alternatePhone}
                          onChange={handleInputChange}
                          placeholder="9123456780"
                          className="w-full pl-11 pr-3.5 py-2.5 bg-[#FAF7F5] border border-gray-200 rounded-xl text-xs text-gray-900 focus:outline-none focus:border-[#E9708A] focus:bg-white transition-all font-mono"
                        />
                      </div>
                    </div>
                    <div className="sm:col-span-2">
                      <label className="text-xs font-medium text-gray-700 block mb-1">
                        Email Address (for order tracking & certificate) <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="email"
                        name="email"
                        required
                        value={formData.email}
                        onChange={handleInputChange}
                        placeholder="ananya@example.com"
                        className="w-full px-3.5 py-2.5 bg-[#FAF7F5] border border-gray-200 rounded-xl text-xs text-gray-900 focus:outline-none focus:border-[#E9708A] focus:bg-white transition-all"
                      />
                    </div>
                  </div>

                  {/* Section: Detailed Flipkart Address Fields */}
                  <div className="pt-2 border-t border-gray-100 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="text-xs font-medium text-gray-700 block mb-1">
                        {currency === 'USD' ? 'ZIP Code' : 'Pincode'} <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        name="pincode"
                        required
                        maxLength={currency === 'USD' ? 10 : 6}
                        pattern={currency === 'USD' ? '[0-9]{5}(-[0-9]{4})?' : '[0-9]{6}'}
                        value={formData.pincode}
                        onChange={handleInputChange}
                        placeholder={currency === 'USD' ? 'e.g. 10001' : 'e.g. 500046'}
                        className="w-full px-3.5 py-2.5 bg-[#FAF7F5] border border-gray-200 rounded-xl text-xs text-gray-900 focus:outline-none focus:border-[#E9708A] focus:bg-white transition-all font-mono"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-gray-700 block mb-1">
                        State <span className="text-red-500">*</span>
                      </label>
                      <select
                        name="state"
                        required
                        value={formData.state}
                        onChange={handleInputChange}
                        className="w-full px-3.5 py-2.5 bg-[#FAF7F5] border border-gray-200 rounded-xl text-xs text-gray-900 focus:outline-none focus:border-[#E9708A] focus:bg-white transition-all"
                      >
                        {INDIAN_STATES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="text-xs font-medium text-gray-700 block mb-1">
                        City / District <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        name="city"
                        required
                        value={formData.city}
                        onChange={handleInputChange}
                        placeholder="e.g. Hyderabad / Kamareddy"
                        className="w-full px-3.5 py-2.5 bg-[#FAF7F5] border border-gray-200 rounded-xl text-xs text-gray-900 focus:outline-none focus:border-[#E9708A] focus:bg-white transition-all"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-gray-700 block mb-1">
                        Flat, House No., Building, Apartment <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        name="houseNo"
                        required
                        value={formData.houseNo}
                        onChange={handleInputChange}
                        placeholder="e.g. Flat 402, Radiant Towers"
                        className="w-full px-3.5 py-2.5 bg-[#FAF7F5] border border-gray-200 rounded-xl text-xs text-gray-900 focus:outline-none focus:border-[#E9708A] focus:bg-white transition-all"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="text-xs font-medium text-gray-700 block mb-1">
                        Area, Colony, Street, Sector, Village <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        name="streetAddress"
                        required
                        value={formData.streetAddress}
                        onChange={handleInputChange}
                        placeholder="e.g. Road No 36, Jubilee Hills / Main Bazar"
                        className="w-full px-3.5 py-2.5 bg-[#FAF7F5] border border-gray-200 rounded-xl text-xs text-gray-900 focus:outline-none focus:border-[#E9708A] focus:bg-white transition-all"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="text-xs font-medium text-gray-700 block mb-1">
                        Landmark <span className="text-gray-400 font-normal">(Optional, e.g. Near Apollo Hospital, Opp Bus Stand)</span>
                      </label>
                      <input
                        type="text"
                        name="landmark"
                        value={formData.landmark}
                        onChange={handleInputChange}
                        placeholder="e.g. Near Big Bazaar / Beside SBI Bank"
                        className="w-full px-3.5 py-2.5 bg-[#FAF7F5] border border-gray-200 rounded-xl text-xs text-gray-900 focus:outline-none focus:border-[#E9708A] focus:bg-white transition-all"
                      />
                    </div>
                  </div>

                  {/* Section: Address Type (Home vs Work) */}
                  <div className="pt-2 border-t border-gray-100">
                    <label className="text-xs font-semibold text-gray-800 block mb-2">
                      Address Type
                    </label>
                    <div className="grid grid-cols-2 gap-3">
                      <label
                        className={`flex items-center gap-2.5 p-3 rounded-xl border cursor-pointer transition-all ${
                          formData.addressType === 'Home'
                            ? 'border-[#E9708A] bg-[#FDF0F3]/50 text-gray-900 font-semibold'
                            : 'border-gray-200 hover:border-gray-300 text-gray-600'
                        }`}
                      >
                        <input
                          type="radio"
                          name="addressType"
                          value="Home"
                          checked={formData.addressType === 'Home'}
                          onChange={handleInputChange}
                          className="accent-[#E9708A]"
                        />
                        <div className="flex items-center gap-1.5 text-xs">
                          <Home className="w-3.5 h-3.5 text-[#E9708A]" />
                          <div>
                            <p className="font-semibold leading-tight">Home</p>
                            <p className="text-[10px] text-gray-500 font-normal">All-day delivery</p>
                          </div>
                        </div>
                      </label>

                      <label
                        className={`flex items-center gap-2.5 p-3 rounded-xl border cursor-pointer transition-all ${
                          formData.addressType === 'Work'
                            ? 'border-[#E9708A] bg-[#FDF0F3]/50 text-gray-900 font-semibold'
                            : 'border-gray-200 hover:border-gray-300 text-gray-600'
                        }`}
                      >
                        <input
                          type="radio"
                          name="addressType"
                          value="Work"
                          checked={formData.addressType === 'Work'}
                          onChange={handleInputChange}
                          className="accent-[#E9708A]"
                        />
                        <div className="flex items-center gap-1.5 text-xs">
                          <Building2 className="w-3.5 h-3.5 text-gray-600" />
                          <div>
                            <p className="font-semibold leading-tight">Work / Office</p>
                            <p className="text-[10px] text-gray-500 font-normal">10 AM - 6 PM</p>
                          </div>
                        </div>
                      </label>
                    </div>
                  </div>

                  {/* Section: Save address for faster future checkout */}
                  <div className="pt-2">
                    <label className="flex items-center gap-2 cursor-pointer text-xs text-gray-700">
                      <input
                        type="checkbox"
                        name="saveAddress"
                        checked={formData.saveAddress}
                        onChange={handleInputChange}
                        className="rounded accent-[#E9708A] w-4 h-4"
                      />
                      <span>Save this delivery address for faster 1-click checkout next time</span>
                    </label>
                  </div>
                </div>
              )}
            </div>

            {/* Payment Method Selector */}
            <div className="bg-white p-6 sm:p-8 rounded-3xl border border-[#EFE9E6] shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-full bg-[#1A1818] text-white text-xs font-bold flex items-center justify-center">
                    3
                  </div>
                  <h2 className="text-sm font-bold uppercase tracking-wider text-gray-900">
                    Payment Gateway & Options
                  </h2>
                </div>
                <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                  {currency === 'INR' ? '🇮🇳 Razorpay Instant UPI' : '🇺🇸 Stripe / PayPal Global'}
                </span>
              </div>

              {/* Interactive Payment Contact Bar */}
              {currency === 'INR' && (
                <div className="p-3.5 rounded-2xl bg-[#FAF7F5] border border-[#EFE9E6] space-y-2.5">
                  {!isEditingPaymentPhone ? (
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2 text-gray-700 min-w-0">
                        <Phone className="w-4 h-4 text-[#E9708A] shrink-0" />
                        <span className="truncate">
                          Using phone:{' '}
                          <strong className="font-mono text-gray-900">
                            {formData.phone ? `+91 ${formData.phone.replace(/\D/g, '').slice(-10)}` : 'Not set yet'}
                          </strong>
                        </span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setPaymentPhoneDraft(formData.phone.replace(/\D/g, '').slice(-10));
                            setPaymentPhoneError(null);
                            setIsEditingPaymentPhone(true);
                          }}
                          className="text-xs font-semibold text-[#C94D6A] hover:underline cursor-pointer"
                        >
                          Edit phone
                        </button>
                        <span className="text-gray-300">|</span>
                        <button
                          type="button"
                          onClick={() => setIsAuthModalOpen(true, 'login')}
                          className="text-xs font-semibold text-gray-600 hover:text-gray-900 hover:underline cursor-pointer"
                        >
                          Switch account
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <label htmlFor="payment-contact-phone" className="text-[11px] font-semibold text-gray-700 block">
                        Update 10-digit mobile number for Razorpay checkout
                      </label>
                      <div className="flex gap-2">
                        <div className="relative flex-1">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-gray-500">
                            +91
                          </span>
                          <input
                            id="payment-contact-phone"
                            type="tel"
                            maxLength={10}
                            value={paymentPhoneDraft}
                            onChange={(e) => {
                              setPaymentPhoneDraft(e.target.value.replace(/\D/g, '').slice(0, 10));
                              setPaymentPhoneError(null);
                            }}
                            placeholder="9876543210"
                            className="w-full pl-11 pr-3 py-2 bg-white border border-gray-300 rounded-xl text-xs font-mono text-gray-900 focus:outline-none focus:border-[#E9708A]"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            if (!/^\d{10}$/.test(paymentPhoneDraft)) {
                              setPaymentPhoneError('Please enter a valid 10-digit mobile number.');
                              return;
                            }
                            setFormData((prev) => ({ ...prev, phone: paymentPhoneDraft }));
                            if (savedAddress) {
                              setSavedAddress({ ...savedAddress, phone: paymentPhoneDraft });
                            }
                            setIsEditingPaymentPhone(false);
                            setPaymentPhoneError(null);
                          }}
                          className="px-3.5 py-2 bg-[#1A1818] hover:bg-black text-white text-xs font-semibold rounded-xl cursor-pointer"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setIsEditingPaymentPhone(false);
                            setPaymentPhoneError(null);
                          }}
                          className="px-3 py-2 bg-white border border-gray-200 hover:bg-gray-100 text-gray-600 text-xs font-semibold rounded-xl cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                      {paymentPhoneError && (
                        <p className="text-[11px] font-medium text-rose-600">{paymentPhoneError}</p>
                      )}
                    </div>
                  )}
                </div>
              )}

              <div className="space-y-3">
                {currency === 'INR' ? (
                  <>
                    <label className="flex items-center justify-between p-4 rounded-2xl border border-[#E9708A] bg-[#FDF0F3]/40 cursor-pointer">
                      <div className="flex items-center gap-3">
                        <input
                          type="radio"
                          name="paymentMethod"
                          value="upi"
                          checked={formData.paymentMethod === 'upi'}
                          onChange={handleInputChange}
                          className="accent-[#E9708A]"
                        />
                        <div>
                          <p className="text-xs font-bold text-gray-900">Instant UPI / QR / Google Pay / PhonePe</p>
                          <p className="text-[11px] text-gray-500">Zero transaction charges via Razorpay</p>
                        </div>
                      </div>
                      <Sparkles className="w-4 h-4 text-[#D4AF37]" />
                    </label>

                    <label className="flex items-center justify-between p-4 rounded-2xl border border-gray-200 hover:border-gray-300 cursor-pointer">
                      <div className="flex items-center gap-3">
                        <input
                          type="radio"
                          name="paymentMethod"
                          value="card"
                          checked={formData.paymentMethod === 'card'}
                          onChange={handleInputChange}
                          className="accent-[#E9708A]"
                        />
                        <div>
                          <p className="text-xs font-bold text-gray-900">Credit / Debit Card / NetBanking</p>
                          <p className="text-[11px] text-gray-500">Visa, Mastercard, RuPay, Amex</p>
                        </div>
                      </div>
                      <CreditCard className="w-4 h-4 text-gray-400" />
                    </label>

                    <label className="flex items-center justify-between p-4 rounded-2xl border border-gray-200 hover:border-gray-300 cursor-pointer">
                      <div className="flex items-center gap-3">
                        <input
                          type="radio"
                          name="paymentMethod"
                          value="cod"
                          checked={formData.paymentMethod === 'cod'}
                          onChange={handleInputChange}
                          className="accent-[#E9708A]"
                        />
                        <div>
                          <p className="text-xs font-bold text-gray-900">Cash on Delivery (COD)</p>
                          <p className="text-[11px] text-gray-500">Pay at doorstep with OTP verification</p>
                        </div>
                      </div>
                      <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    </label>
                  </>
                ) : (
                  <>
                    <label className="flex items-center justify-between p-4 rounded-2xl border border-[#E9708A] bg-[#FDF0F3]/40 cursor-pointer">
                      <div className="flex items-center gap-3">
                        <input
                          type="radio"
                          name="paymentMethod"
                          value="stripe"
                          checked={formData.paymentMethod === 'stripe'}
                          onChange={handleInputChange}
                          className="accent-[#E9708A]"
                        />
                        <div>
                          <p className="text-xs font-bold text-gray-900">Credit Card / Apple Pay (Stripe)</p>
                          <p className="text-[11px] text-gray-500">Worldwide encrypted checkout</p>
                        </div>
                      </div>
                      <CreditCard className="w-4 h-4 text-[#E9708A]" />
                    </label>

                    <label className="flex items-center justify-between p-4 rounded-2xl border border-gray-200 hover:border-gray-300 cursor-pointer">
                      <div className="flex items-center gap-3">
                        <input
                          type="radio"
                          name="paymentMethod"
                          value="paypal"
                          checked={formData.paymentMethod === 'paypal'}
                          onChange={handleInputChange}
                          className="accent-[#E9708A]"
                        />
                        <div>
                          <p className="text-xs font-bold text-gray-900">PayPal Express</p>
                          <p className="text-[11px] text-gray-500">Buyer protection guaranteed</p>
                        </div>
                      </div>
                    </label>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Right: Order Summary Sidebar */}
          <div className="lg:col-span-5 space-y-4">
            <div className="bg-white p-6 rounded-3xl border border-[#EFE9E6] shadow-xs space-y-4">
              <h3 className="text-sm font-bold uppercase tracking-wider text-gray-900 pb-3 border-b border-gray-100">
                Order Summary ({cart.reduce((t, i) => t + i.quantity, 0)} Items)
              </h3>

              {/* Items preview */}
              <div className="max-h-64 overflow-y-auto space-y-3 pr-1">
                {cart.map((item) => (
                  <div key={item.id} className="flex items-center gap-3 text-xs">
                    <div className="relative w-14 h-14 rounded-xl overflow-hidden bg-gray-50 shrink-0 border border-gray-100">
                      <Image src={item.image} alt={item.productName} fill className="object-cover" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-medium text-gray-900 truncate">{item.productName}</h4>
                      <p className="text-[11px] text-gray-500">{item.variantName} {item.size ? `• ${item.size}` : ''}</p>
                    </div>
                    <span className="font-bold text-gray-900">
                      {currency === 'INR'
                        ? `₹${(item.priceINR * item.quantity).toLocaleString('en-IN')}`
                        : `$${item.priceUSD * item.quantity}`}
                    </span>
                  </div>
                ))}
              </div>

              {/* Coupon Code Selector */}
              <div className="pt-3 border-t border-gray-100">
                <CouponBox />
              </div>

              {/* Totals Breakdown */}
              <div className="space-y-2 text-xs text-gray-600 pt-3 border-t border-gray-100">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span className="font-semibold text-gray-900">
                    {currency === 'INR' ? `₹${subtotal.toLocaleString('en-IN')}` : `$${subtotal}`}
                  </span>
                </div>
                {discountAmount > 0 && appliedCoupon && (
                  <div className="flex justify-between text-[#C94D6A] font-semibold">
                    <span>Coupon ({appliedCoupon.code})</span>
                    <span>
                      -{currency === 'INR' ? `₹${discountAmount.toLocaleString('en-IN')}` : `$${discountAmount}`}
                    </span>
                  </div>
                )}
                <div className="flex justify-between text-emerald-700">
                  <span>{shippingRule?.label || 'Insured Express Shipping'}</span>
                  <span>{isFreeShipping ? 'FREE' : currency === 'INR' ? `₹${shippingCost}` : `$${shippingCost}`}</span>
                </div>
                {taxAmount > 0 && (
                  <div className="flex justify-between text-gray-600">
                    <span>{storeSettings?.tax.label || 'Tax'} ({taxRatePercent}%)</span>
                    <span className="font-semibold text-gray-900">
                      {currency === 'INR' ? `₹${taxAmount.toLocaleString('en-IN')}` : `$${taxAmount}`}
                    </span>
                  </div>
                )}
                <div className="flex justify-between pt-2 border-t border-gray-100 text-sm font-bold text-gray-900">
                  <span>Total Payable</span>
                  <span className="text-base text-[#E9708A]">
                    {currency === 'INR' ? `₹${grandTotal.toLocaleString('en-IN')}` : `$${grandTotal}`}
                  </span>
                </div>
                <p className="text-[11px] text-gray-400">
                  {taxExclusive
                    ? `${storeSettings?.tax.label || 'Tax'} (${taxRatePercent}%) calculated live from store settings.`
                    : `Inclusive of all applicable taxes (${SITE_CONFIG.shipping.gstRatePercent}% GST on fine jewelry in India).`}
                </p>
              </div>

              {checkoutError && (
                <div
                  role="alert"
                  className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium flex items-start gap-2"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                  <span>{checkoutError}</span>
                </div>
              )}

              {/* Submit CTA */}
              <button
                type="submit"
                disabled={isProcessing}
                className={`w-full py-4 text-white text-xs sm:text-sm font-semibold uppercase tracking-widest rounded-2xl flex items-center justify-center gap-2 shadow-lg transition-all disabled:opacity-70 disabled:cursor-not-allowed cursor-pointer ${
                  !user
                    ? 'bg-[#E9708A] hover:bg-[#d45d77]'
                    : 'bg-[#1A1818] hover:bg-black'
                }`}
              >
                {isProcessing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Processing Secure Payment...</span>
                  </>
                ) : !user ? (
                  <>
                    <Lock className="w-4 h-4" /> ⚡ Sign In / Register to Place Order
                  </>
                ) : (
                  <>
                    Complete Order <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>

              <div className="flex items-center justify-center gap-2 text-[11px] text-gray-500 pt-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                <span>Express Insured Shipping • 7-Day Returns</span>
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
