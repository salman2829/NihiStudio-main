'use client';

import React from 'react';
import { Sparkles, RotateCcw, Truck, MessageCircle } from 'lucide-react';
import { SITE_CONFIG } from '@/config/site';

const BADGES = [
  {
    icon: Sparkles,
    title: 'Everyday Fine Style',
    description: 'Thoughtfully crafted jewelry designed to elevate your daily look effortlessly.',
  },
  {
    icon: RotateCcw,
    title: '7-Day Returns',
    description: 'Simple 7-day returns on eligible unused items in original packaging.',
  },
  {
    icon: Truck,
    title: 'Express Insured Delivery',
    description: 'Dispatched in discreet, tamper-evident gift packaging across India & US.',
  },
  {
    icon: MessageCircle,
    title: 'Dedicated Support',
    description: `Available ${SITE_CONFIG.supportHours} via WhatsApp and email.`,
  },
];

export default function TrustBadges() {
  return (
    <section className="py-12 bg-[#FAF7F5] border-y border-[#EFE9E6]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8">
          {BADGES.map((badge, idx) => {
            const Icon = badge.icon;
            return (
              <div
                key={idx}
                className="flex items-start gap-4 p-4 rounded-2xl bg-white border border-[#EFE9E6] shadow-xs hover:shadow-md transition-shadow"
              >
                <div className="w-12 h-12 rounded-xl bg-[#FDF0F3] text-[#E9708A] flex items-center justify-center shrink-0">
                  <Icon className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-gray-900 leading-snug">
                    {badge.title}
                  </h3>
                  <p className="text-xs text-gray-500 mt-1 leading-relaxed">
                    {badge.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
