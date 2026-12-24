'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Package,
  Search,
  Truck,
  CheckCircle2,
  Clock,
  AlertCircle,
  Loader2,
  MapPin,
  Sparkles,
  ArrowRight,
} from 'lucide-react';

interface TrackedOrder {
  id: number;
  number: string;
  status: string;
  dateCreated: string;
  currency: string;
  subtotal: number;
  discountTotal: number;
  shippingTotal: number;
  total: number;
  paymentMethodTitle: string;
  items: Array<{ id: number; name: string; quantity: number; total: number }>;
  destination: { city: string; state: string; postcode: string; country: string };
  shipmentTracking: { status?: string; awb?: string; courier?: string; etd?: string } | null;
}

const STATUS_STEPS = [
  { key: 'pending', label: 'Order Placed' },
  { key: 'processing', label: 'Preparing & Packing' },
  { key: 'completed', label: 'Delivered' },
];

export default function TrackOrderPage() {
  const [orderId, setOrderId] = useState('');
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [order, setOrder] = useState<TrackedOrder | null>(null);

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setOrder(null);

    if (!orderId.trim() || !email.trim()) {
      setError('Please enter both your Order ID and email address.');
      return;
    }

    setIsLoading(true);
    try {
      const res = await fetch('/api/orders/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId: orderId.trim(), email: email.trim() }),
      });
      const data = await res.json();
      if (!res.ok || !data.order) {
        setError(data.error || 'We could not find an order matching those details.');
      } else {
        setOrder(data.order);
      }
    } catch {
      setError('Unable to reach our order tracking service right now. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const currencySymbol = order?.currency === 'USD' ? '$' : '₹';
  const activeStepIndex = order
    ? order.status === 'completed'
      ? 2
      : order.status === 'processing'
      ? 1
      : order.status === 'cancelled' || order.status === 'refunded' || order.status === 'failed'
      ? -1
      : 0
    : 0;

  return (
    <div className="bg-[#FAF7F5]/50 min-h-screen py-12 sm:py-16">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Heading */}
        <div className="text-center space-y-3">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FDF0F3] text-[#E9708A] text-xs font-bold uppercase tracking-widest border border-[#F5D5DD]">
            <Truck className="w-3.5 h-3.5 text-[#D4AF37]" /> Real-Time Status
          </div>
          <h1 className="font-serif text-3xl sm:text-5xl font-bold text-[#1A1818]">
            Track Your Order
          </h1>
          <p className="text-xs sm:text-sm text-gray-600 max-w-md mx-auto">
            Enter your Order ID (from your confirmation email) and the email address used at checkout to check live fulfillment and shipping status.
          </p>
        </div>

        {/* Lookup Form */}
        <form
          onSubmit={handleTrack}
          className="bg-white rounded-3xl p-6 sm:p-8 border border-[#EFE9E6] shadow-sm space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="track-order-id" className="text-xs font-bold uppercase tracking-wider text-gray-700 block mb-1.5">
                Order ID *
              </label>
              <input
                id="track-order-id"
                type="text"
                required
                value={orderId}
                onChange={(e) => setOrderId(e.target.value)}
                placeholder="e.g. 28 or #28"
                className="w-full px-4 py-3 bg-[#FAF7F5] border border-[#EFE9E6] rounded-xl text-sm text-gray-900 focus:outline-none focus:border-[#E9708A] focus:bg-white transition-all"
              />
            </div>
            <div>
              <label htmlFor="track-email" className="text-xs font-bold uppercase tracking-wider text-gray-700 block mb-1.5">
                Billing Email *
              </label>
              <input
                id="track-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-4 py-3 bg-[#FAF7F5] border border-[#EFE9E6] rounded-xl text-sm text-gray-900 focus:outline-none focus:border-[#E9708A] focus:bg-white transition-all"
              />
            </div>
          </div>

          {error && (
            <div className="flex items-start gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3.5 bg-[#1A1818] hover:bg-black text-white text-xs sm:text-sm font-semibold uppercase tracking-widest rounded-xl transition-all shadow-md inline-flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> Checking Status...
              </>
            ) : (
              <>
                <Search className="w-4 h-4 text-[#E9708A]" /> Track Order
              </>
            )}
          </button>
        </form>

        {/* Order Result Card */}
        {order && (
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#EFE9E6] shadow-sm space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-gray-100">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-[#D4AF37]">Order Found</p>
                <h2 className="font-serif text-2xl font-bold text-[#1A1818]">Order #{order.number}</h2>
                <p className="text-xs text-gray-500 mt-0.5">
                  Placed on{' '}
                  {new Date(order.dateCreated).toLocaleDateString('en-IN', {
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                  })}
                </p>
              </div>
              <span
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider ${
                  order.status === 'completed'
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : order.status === 'processing'
                    ? 'bg-blue-50 text-blue-700 border border-blue-200'
                    : order.status === 'cancelled' || order.status === 'refunded' || order.status === 'failed'
                    ? 'bg-rose-50 text-rose-700 border border-rose-200'
                    : 'bg-amber-50 text-amber-800 border border-amber-200'
                }`}
              >
                {order.status}
              </span>
            </div>

            {/* Progress Timeline */}
            {activeStepIndex >= 0 ? (
              <div className="grid grid-cols-3 gap-2">
                {STATUS_STEPS.map((step, idx) => {
                  const done = idx <= activeStepIndex;
                  return (
                    <div key={step.key} className="text-center space-y-2">
                      <div
                        className={`w-9 h-9 rounded-full mx-auto flex items-center justify-center border-2 transition-colors ${
                          done
                            ? 'bg-[#1A1818] border-[#1A1818] text-white'
                            : 'bg-[#FAF7F5] border-gray-200 text-gray-400'
                        }`}
                      >
                        {idx === 2 ? (
                          <CheckCircle2 className="w-4 h-4" />
                        ) : idx === 1 ? (
                          <Sparkles className="w-4 h-4 text-[#D4AF37]" />
                        ) : (
                          <Clock className="w-4 h-4" />
                        )}
                      </div>
                      <p className={`text-[11px] font-semibold ${done ? 'text-[#1A1818]' : 'text-gray-400'}`}>
                        {step.label}
                      </p>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
                This order is currently marked as <strong className="uppercase">{order.status}</strong>. Reach out to our concierge if you have questions about your refund or replacement.
              </div>
            )}

            {/* Shiprocket Live Tracking Info */}
            {order.shipmentTracking && (
              <div className="p-4 rounded-2xl bg-[#FDF0F3]/60 border border-[#F5D5DD] space-y-1 text-xs">
                <p className="font-bold text-[#C94D6A] uppercase tracking-wider flex items-center gap-1.5">
                  <Truck className="w-4 h-4" /> Live Courier Tracking
                </p>
                {order.shipmentTracking.courier && (
                  <p className="text-gray-700">Courier: <strong>{order.shipmentTracking.courier}</strong></p>
                )}
                {order.shipmentTracking.awb && (
                  <p className="text-gray-700 font-mono">AWB: <strong>{order.shipmentTracking.awb}</strong></p>
                )}
                {order.shipmentTracking.status && (
                  <p className="text-gray-700">Current Status: <strong>{order.shipmentTracking.status}</strong></p>
                )}
                {order.shipmentTracking.etd && (
                  <p className="text-gray-700">Estimated Delivery: <strong>{order.shipmentTracking.etd}</strong></p>
                )}
              </div>
            )}

            {/* Items Summary */}
            <div className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-gray-500 flex items-center gap-1.5">
                <Package className="w-4 h-4 text-[#E9708A]" /> Items in Order
              </p>
              <div className="divide-y divide-gray-100 rounded-2xl border border-[#EFE9E6] bg-[#FAF7F5]/60 px-4">
                {order.items.map((item) => (
                  <div key={item.id} className="py-3 flex items-center justify-between text-xs gap-3">
                    <span className="font-medium text-gray-900">
                      {item.name} <span className="text-gray-400">× {item.quantity}</span>
                    </span>
                    <span className="font-bold text-gray-900 shrink-0">
                      {currencySymbol}{item.total.toLocaleString('en-IN')}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Totals & Destination */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div className="p-4 rounded-2xl bg-[#FAF7F5] border border-[#EFE9E6] text-xs space-y-1">
                <p className="font-bold text-gray-900 flex items-center gap-1.5 mb-1">
                  <MapPin className="w-4 h-4 text-[#D4AF37]" /> Shipping Destination
                </p>
                <p className="text-gray-600">
                  {[order.destination.city, order.destination.state, order.destination.postcode]
                    .filter(Boolean)
                    .join(', ')}
                </p>
                <p className="text-gray-500">Payment: {order.paymentMethodTitle}</p>
              </div>

              <div className="p-4 rounded-2xl bg-[#FAF7F5] border border-[#EFE9E6] text-xs space-y-1">
                <div className="flex justify-between text-gray-600">
                  <span>Subtotal</span>
                  <span>{currencySymbol}{order.subtotal.toLocaleString('en-IN')}</span>
                </div>
                {order.discountTotal > 0 && (
                  <div className="flex justify-between text-[#C94D6A] font-semibold">
                    <span>Discount</span>
                    <span>-{currencySymbol}{order.discountTotal.toLocaleString('en-IN')}</span>
                  </div>
                )}
                <div className="flex justify-between text-gray-600">
                  <span>Shipping</span>
                  <span>{order.shippingTotal > 0 ? `${currencySymbol}${order.shippingTotal}` : 'FREE'}</span>
                </div>
                <div className="flex justify-between font-bold text-gray-900 text-sm pt-1.5 border-t border-gray-200">
                  <span>Total</span>
                  <span className="text-[#E9708A]">{currencySymbol}{order.total.toLocaleString('en-IN')}</span>
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="text-center pt-2">
          <Link
            href="/contact"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C94D6A] hover:underline"
          >
            Need help with an order? Contact our Concierge <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
