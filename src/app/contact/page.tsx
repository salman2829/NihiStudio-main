'use client';

import React, { useState } from 'react';
import {
  Mail,
  Phone,
  Clock,
  MessageCircle,
  Check,
  HelpCircle,
  ChevronDown,
  AlertCircle,
} from 'lucide-react';
import { SITE_CONFIG, getWhatsAppUrl } from '@/config/site';

const FAQS = [
  {
    q: 'What is your return policy?',
    a: 'We offer 7-day returns on eligible unused items in their original condition and packaging. To request a return, please reach out to our team with your Order ID within 7 days of delivery.',
  },
  {
    q: 'What are your customer support timings?',
    a: `Our support team is available ${SITE_CONFIG.supportHours} via WhatsApp and email.`,
  },
  {
    q: 'Is custom engraving available?',
    a: 'Yes! Custom engraving is available on eligible designs. Please note that personalized items are made to order — reach out to our team on WhatsApp before ordering if you have sizing or text questions.',
  },
  {
    q: 'How long does express shipping take?',
    a: 'Ready-to-ship orders are dispatched within 24–48 business hours in velvet gift boxes. Deliveries across major Indian cities take 2–4 business days; other Indian locations take 4–6 business days. US and international deliveries take 5–8 business days.',
  },
];

const INITIAL_FORM = {
  name: '',
  email: '',
  orderId: '',
  subject: 'product-inquiry',
  message: '',
};

export default function ContactPage() {
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [error, setError] = useState<string | null>(null);
  const [submittedName, setSubmittedName] = useState<string | null>(null);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const name = formData.name.trim();
    const email = formData.email.trim();
    const message = formData.message.trim();

    if (name.length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError('Please enter a valid email address so we can reply.');
      return;
    }
    if (message.length < 10) {
      setError('Please include a short message (at least 10 characters).');
      return;
    }

    setSubmittedName(name);
  };

  const handleReset = () => {
    setFormData(INITIAL_FORM);
    setError(null);
    setSubmittedName(null);
  };

  return (
    <div className="bg-[#FAF7F5]/40 min-h-screen py-10 sm:py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-12">
          <span className="text-xs font-bold uppercase tracking-widest text-[#E9708A]">
            Client Concierge &amp; Care
          </span>
          <h1 className="text-3xl sm:text-4xl font-serif font-semibold text-gray-900 mt-1">
            We&apos;re Here to Assist You
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-2">
            Have questions about styling, order status, custom sizing, or 7-day returns? Reach us {SITE_CONFIG.supportHours}.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10">
          {/* Left: Contact Form */}
          <div className="lg:col-span-7 bg-white p-6 sm:p-10 rounded-3xl border border-[#EFE9E6] shadow-xs">
            {submittedName ? (
              <div className="py-12 text-center space-y-4">
                <div className="w-16 h-16 rounded-full bg-[#FDF0F3] text-[#E9708A] flex items-center justify-center mx-auto">
                  <Check className="w-8 h-8" />
                </div>
                <h2 className="text-xl font-serif font-bold text-gray-900">Message Received</h2>
                <p className="text-xs sm:text-sm text-gray-600 max-w-md mx-auto">
                  Thank you, {submittedName}. Your inquiry has been noted — for the fastest response, you can also chat with us directly on WhatsApp ({SITE_CONFIG.supportHours}).
                </p>
                <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                  <a
                    href={getWhatsAppUrl()}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold uppercase tracking-wider rounded-xl transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" /> Chat with us on WhatsApp
                  </a>
                  <button
                    type="button"
                    onClick={handleReset}
                    className="w-full sm:w-auto px-6 py-3 bg-[#1A1818] text-white text-xs font-semibold uppercase tracking-wider rounded-xl hover:bg-black transition-colors cursor-pointer"
                  >
                    Send Another Message
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="space-y-4">
                <h2 className="text-base font-serif font-bold text-gray-900 pb-2 border-b border-gray-100">
                  Send a Message to Our Team
                </h2>

                {error && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                    <span>{error}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="contact-name" className="text-xs font-medium text-gray-700 block mb-1">
                      Your Full Name <span className="text-rose-500">*</span>
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      required
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="Ananya Sharma"
                      className="w-full px-3.5 py-2.5 bg-[#FAF7F5] border border-gray-200 rounded-xl text-xs sm:text-sm text-gray-900 focus:outline-none focus:border-[#E9708A] focus:bg-white transition-colors"
                    />
                  </div>
                  <div>
                    <label htmlFor="contact-email" className="text-xs font-medium text-gray-700 block mb-1">
                      Email Address <span className="text-rose-500">*</span>
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      required
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      placeholder="ananya@example.com"
                      className="w-full px-3.5 py-2.5 bg-[#FAF7F5] border border-gray-200 rounded-xl text-xs sm:text-sm text-gray-900 focus:outline-none focus:border-[#E9708A] focus:bg-white transition-colors"
                    />
                  </div>
                  <div>
                    <label htmlFor="contact-order-id" className="text-xs font-medium text-gray-700 block mb-1">
                      Order ID (if applicable)
                    </label>
                    <input
                      id="contact-order-id"
                      type="text"
                      value={formData.orderId}
                      onChange={(e) => setFormData({ ...formData, orderId: e.target.value })}
                      placeholder="e.g. #45"
                      className="w-full px-3.5 py-2.5 bg-[#FAF7F5] border border-gray-200 rounded-xl text-xs sm:text-sm text-gray-900 focus:outline-none focus:border-[#E9708A] focus:bg-white transition-colors"
                    />
                  </div>
                  <div>
                    <label htmlFor="contact-subject" className="text-xs font-medium text-gray-700 block mb-1">
                      Inquiry Type <span className="text-rose-500">*</span>
                    </label>
                    <select
                      id="contact-subject"
                      value={formData.subject}
                      onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                      className="w-full px-3.5 py-2.5 bg-[#FAF7F5] border border-gray-200 rounded-xl text-xs sm:text-sm text-gray-900 focus:outline-none focus:border-[#E9708A] focus:bg-white transition-colors"
                    >
                      <option value="product-inquiry">Product Inquiry &amp; Styling</option>
                      <option value="order-tracking">Order Tracking &amp; Dispatch</option>
                      <option value="custom-engraving">Custom Requests &amp; Gifting</option>
                      <option value="returns">7-Day Returns</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor="contact-message" className="text-xs font-medium text-gray-700 block mb-1">
                    Your Message <span className="text-rose-500">*</span>
                  </label>
                  <textarea
                    id="contact-message"
                    rows={4}
                    required
                    value={formData.message}
                    onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                    placeholder="Tell us how our team can help you..."
                    className="w-full px-3.5 py-2.5 bg-[#FAF7F5] border border-gray-200 rounded-xl text-xs sm:text-sm text-gray-900 focus:outline-none focus:border-[#E9708A] focus:bg-white transition-colors"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-3.5 bg-[#1A1818] hover:bg-black text-white text-xs font-bold uppercase tracking-widest rounded-xl transition-all shadow-md cursor-pointer"
                >
                  Submit Inquiry
                </button>
              </form>
            )}
          </div>

          {/* Right: Quick Contacts & FAQs */}
          <div className="lg:col-span-5 space-y-6">
            {/* Quick Contact Box */}
            <div className="bg-white p-6 rounded-3xl border border-[#EFE9E6] shadow-xs space-y-4">
              <h3 className="text-sm font-bold uppercase tracking-wider text-gray-900">
                Direct Channels
              </h3>

              <div className="space-y-3 text-xs text-gray-700">
                <a
                  href={`tel:+${SITE_CONFIG.whatsappNumber}`}
                  className="flex items-center gap-3 p-3 rounded-2xl bg-[#FAF7F5] hover:bg-[#FDF0F3]/60 transition-colors"
                >
                  <Phone className="w-5 h-5 text-emerald-600 shrink-0" />
                  <div>
                    <span className="font-semibold block text-gray-900">Phone &amp; WhatsApp</span>
                    <span className="text-gray-600">{SITE_CONFIG.whatsappDisplay}</span>
                  </div>
                </a>

                <a
                  href={`mailto:${SITE_CONFIG.supportEmail}`}
                  className="flex items-center gap-3 p-3 rounded-2xl bg-[#FAF7F5] hover:bg-[#FDF0F3]/60 transition-colors"
                >
                  <Mail className="w-5 h-5 text-[#E9708A] shrink-0" />
                  <div>
                    <span className="font-semibold block text-gray-900">Email Support</span>
                    <span className="text-gray-600 break-all">{SITE_CONFIG.supportEmail}</span>
                  </div>
                </a>

                <div className="flex items-center gap-3 p-3 rounded-2xl bg-[#FAF7F5]">
                  <Clock className="w-5 h-5 text-[#D4AF37] shrink-0" />
                  <div>
                    <span className="font-semibold block text-gray-900">Support Hours</span>
                    <span className="text-gray-600">{SITE_CONFIG.supportHours}</span>
                  </div>
                </div>

                <a
                  href={getWhatsAppUrl()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-3.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold rounded-2xl flex items-center justify-center gap-2 shadow-md transition-all"
                >
                  <MessageCircle className="w-5 h-5 shrink-0" />
                  <span>Chat with us on WhatsApp</span>
                </a>
              </div>
            </div>

            {/* FAQs Accordion */}
            <div className="bg-white p-6 rounded-3xl border border-[#EFE9E6] shadow-xs space-y-3">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-gray-900 pb-2 border-b border-gray-100">
                <HelpCircle className="w-4 h-4 text-[#D4AF37]" /> Frequently Asked Questions
              </div>

              <div className="space-y-2">
                {FAQS.map((faq, idx) => (
                  <div key={idx} className="border border-gray-100 rounded-xl overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setOpenFaqIndex(openFaqIndex === idx ? null : idx)}
                      aria-expanded={openFaqIndex === idx}
                      className="w-full p-3 bg-[#FAF7F5] flex items-center justify-between gap-2 text-left text-xs font-semibold text-gray-900 cursor-pointer"
                    >
                      <span>{faq.q}</span>
                      <ChevronDown
                        className={`w-3.5 h-3.5 text-gray-500 shrink-0 transition-transform ${
                          openFaqIndex === idx ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {openFaqIndex === idx && (
                      <div className="p-3 bg-white text-xs text-gray-600 leading-relaxed">
                        {faq.a}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
