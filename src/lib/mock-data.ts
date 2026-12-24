import { Product } from './types';

export const HERO_SLIDES = [
  {
    id: '1',
    title: 'Everyday Fine Jewelry',
    subtitle: 'Crafted for daily radiance and effortless styling.',
    tag: 'NEW FESTIVE LAUNCH',
    ctaText: 'Explore Collection',
    ctaLink: '/shop?category=Rings',
    bgImage: 'https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?q=80&w=1600&auto=format&fit=crop',
    colorTheme: 'light',
  },
  {
    id: '2',
    title: 'Timeless Elegance',
    subtitle: 'Delicate silhouettes designed for every occasion.',
    tag: 'CURATED EDIT 2026',
    ctaText: 'Shop All Jewelry',
    ctaLink: '/shop',
    bgImage: 'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?q=80&w=1600&auto=format&fit=crop',
    colorTheme: 'light',
  },
  {
    id: '3',
    title: 'Bespoke Personalization',
    subtitle: 'Custom engraving & velvet gift box packaging for memorable gifting.',
    tag: 'GIFTING SUITE',
    ctaText: 'Personalize Now',
    ctaLink: '/shop?category=Gifts',
    bgImage: 'https://images.unsplash.com/photo-1573408301185-9146fe634ad0?q=80&w=1600&auto=format&fit=crop',
    colorTheme: 'light',
  },
];

export const CATEGORIES: Array<{
  id: string;
  name: string;
  slug: string;
  image: string;
  itemCount: number;
  description: string;
}> = [];

export const PRODUCTS: Product[] = [];

export const TRUST_BADGES = [
  {
    icon: 'Sparkles',
    title: 'Everyday Fine Style',
    description: 'Thoughtfully curated jewelry crafted for daily wear.',
  },
  {
    icon: 'RotateCcw',
    title: '7-Day Returns',
    description: 'Simple 7-day returns on eligible unused items in original packaging.',
  },
  {
    icon: 'Truck',
    title: 'Express Insured Shipping',
    description: 'Dispatched in discreet tamper-evident gift packaging.',
  },
  {
    icon: 'MessageCircle',
    title: 'Dedicated Support',
    description: 'Available 10 AM – 8 PM, 7 days a week via WhatsApp and email.',
  },
];

export const TESTIMONIALS = [
  {
    id: 't1',
    author: 'Sunil & Tanvi G.',
    role: 'Anniversary Gift, Bengaluru',
    quote: 'Ordered a necklace gift set for my wife. The presentation and velvet gift box felt truly thoughtful and special.',
    image: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=300&auto=format&fit=crop',
    productPurchased: 'Nihi Studio Gift Collection',
  },
  {
    id: 't2',
    author: 'Meera Nair',
    role: 'New Delhi',
    quote: 'Minimal, comfortable, and easy to pair with everyday outfits. Delivery arrived neatly packed right on time.',
    image: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?q=80&w=300&auto=format&fit=crop',
    productPurchased: 'Nihi Studio Everyday Edit',
  },
];

export const INSTAGRAM_POSTS = [
  {
    id: 'ig-1',
    handle: '@nihistudio_official',
    image: 'https://images.unsplash.com/photo-1605100804763-247f67b3557e?q=80&w=600&auto=format&fit=crop',
    likes: '2.4K',
    caption: 'Stack your everyday sparkle ✨ Tap to explore our rings.',
  },
  {
    id: 'ig-2',
    handle: '@nihistudio_official',
    image: 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?q=80&w=600&auto=format&fit=crop',
    likes: '1.8K',
    caption: 'Delicate chains made for effortless layering 🕊️',
  },
  {
    id: 'ig-3',
    handle: '@nihistudio_official',
    image: 'https://images.unsplash.com/photo-1630019852942-f89202989a59?q=80&w=600&auto=format&fit=crop',
    likes: '3.1K',
    caption: 'Minimal everyday hoops to complete any look 🌟',
  },
  {
    id: 'ig-4',
    handle: '@nihistudio_official',
    image: 'https://images.unsplash.com/photo-1599643477877-530eb83abc8e?q=80&w=600&auto=format&fit=crop',
    likes: '4.2K',
    caption: 'Timeless bracelet styling for day-to-night wear 💎',
  },
];
