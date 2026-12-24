/**
 * Central Site & Store Configuration
 * ----------------------------------
 * Update support contact details, social URLs, and shipping thresholds here.
 */
export const SITE_CONFIG = {
  name: 'Nihi Studio',
  legalName: 'Nihi Studio Fine Jewelry Pvt. Ltd.',
  tagline: 'Everyday Fine Jewelry',
  url: process.env.NEXT_PUBLIC_SITE_URL || 'https://www.nihistudio.com',
  supportEmail: 'care@nihistudio.com',
  // Official WhatsApp Business number (digits only, with country code)
  whatsappNumber: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || '919392820086',
  whatsappDisplay: '+91 93928 20086',
  whatsappMessage: 'Hi Nihi Studio, I have a question about your products.',
  instagramHandle: '@nihistudio_official',
  supportHours: '10 AM – 8 PM, 7 days a week',
  shipping: {
    freeThresholdINR: 999,
    flatRateINR: 99,
    freeThresholdUSD: 15,
    flatRateUSD: 5,
    giftWrapINR: 199,
    giftWrapUSD: 3,
    gstRatePercent: 3, // Jewelry GST in India (prices are GST-inclusive)
  },
} as const;

export function getWhatsAppUrl(customMessage?: string): string {
  const num = SITE_CONFIG.whatsappNumber.replace(/\D/g, '');
  const text = encodeURIComponent(customMessage || SITE_CONFIG.whatsappMessage);
  return `https://wa.me/${num}?text=${text}`;
}
