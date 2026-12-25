'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Search, X, ArrowRight, Sparkles } from 'lucide-react';
import { useStore } from '@/store/useStore';
import { Product } from '@/lib/types';
import { matchesProductSearch } from '@/lib/search';
import Link from 'next/link';
import Image from 'next/image';

const POPULAR_SEARCHES = ['Chains', 'Beads', 'Rings', 'Bracelets', 'Necklaces', 'Gift'];

export default function SearchModal() {
  const router = useRouter();
  const { isSearchOpen, setIsSearchOpen, currency } = useStore();
  const [query, setQuery] = useState('');
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isSearchOpen) {
      document.body.style.overflow = 'unset';
      return;
    }

    let cancelled = false;
    setTimeout(() => inputRef.current?.focus(), 50);
    document.body.style.overflow = 'hidden';

    Promise.resolve()
      .then(() => {
        if (!cancelled) setIsLoading(true);
        return fetch('/api/products', { cache: 'no-store' });
      })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data && Array.isArray(data.products)) {
          setProducts(data.products);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isSearchOpen]);

  if (!isSearchOpen) return null;

  const trimmedQuery = query.trim();
  const filteredProducts =
    trimmedQuery === ''
      ? []
      : products.filter((p) => matchesProductSearch(p, trimmedQuery));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!trimmedQuery) return;
    setIsSearchOpen(false);
    router.push(`/shop?search=${encodeURIComponent(trimmedQuery)}`);
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-start justify-center pt-16 sm:pt-24 px-4">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
        onClick={() => setIsSearchOpen(false)}
      />

      {/* Modal Container */}
      <div className="relative w-full max-w-2xl bg-white rounded-2xl shadow-2xl overflow-hidden border border-[#EFE9E6] z-10 animate-scaleUp">
        {/* Search Input Bar */}
        <form onSubmit={handleSubmit} className="p-4 sm:p-6 border-b border-gray-100 flex items-center gap-3">
          <Search className="w-5 h-5 text-gray-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search rings, chains, necklaces, bracelets..."
            className="w-full text-base sm:text-lg text-gray-900 placeholder-gray-400 bg-transparent outline-none font-normal"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="text-gray-400 hover:text-gray-600 p-1 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setIsSearchOpen(false)}
            className="text-xs uppercase tracking-wider font-semibold text-gray-500 hover:text-gray-800 px-2 py-1 bg-gray-100 rounded-md cursor-pointer"
          >
            ESC
          </button>
        </form>

        {/* Results / Popular suggestions */}
        <div className="max-h-[60vh] overflow-y-auto p-4 sm:p-6">
          {trimmedQuery === '' ? (
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-gray-400 mb-3 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#D4AF37]" /> Popular Searches
              </p>
              <div className="flex flex-wrap gap-2">
                {POPULAR_SEARCHES.map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => setQuery(term)}
                    className="px-3.5 py-1.5 rounded-full text-xs sm:text-sm bg-[#FAF7F5] text-gray-700 hover:bg-[#FDF0F3] hover:text-[#E9708A] transition-colors border border-gray-200/60 cursor-pointer"
                  >
                    {term}
                  </button>
                ))}
              </div>
            </div>
          ) : isLoading ? (
            <div className="py-10 text-center text-xs text-gray-400">
              Searching live catalog...
            </div>
          ) : filteredProducts.length > 0 ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                  Products ({filteredProducts.length})
                </p>
                <Link
                  href={`/shop?search=${encodeURIComponent(trimmedQuery)}`}
                  onClick={() => setIsSearchOpen(false)}
                  className="text-xs font-semibold text-[#E9708A] hover:underline"
                >
                  View all results
                </Link>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {filteredProducts.map((product) => {
                  const firstVar = product.variants[0];
                  const price = currency === 'INR' ? `₹${firstVar.priceINR.toLocaleString('en-IN')}` : `$${firstVar.priceUSD}`;
                  return (
                    <Link
                      key={product.id}
                      href={`/product/${product.slug}`}
                      onClick={() => setIsSearchOpen(false)}
                      className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-[#FAF7F5] transition-colors border border-transparent hover:border-[#EFE9E6] group"
                    >
                      <div className="relative w-14 h-14 rounded-lg overflow-hidden bg-gray-50 shrink-0">
                        <Image
                          src={product.featuredImage}
                          alt={product.name}
                          fill
                          className="object-cover group-hover:scale-105 transition-transform"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="text-sm font-medium text-gray-900 truncate group-hover:text-[#E9708A] transition-colors">
                          {product.name}
                        </h4>
                        <p className="text-xs text-gray-500 truncate">{product.category}</p>
                        <p className="text-sm font-bold text-gray-900 mt-0.5">{price}</p>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="py-12 text-center">
              <p className="text-gray-500 text-sm">No jewelry found matching &quot;{trimmedQuery}&quot;</p>
              <Link
                href="/shop"
                onClick={() => setIsSearchOpen(false)}
                className="inline-flex items-center gap-1.5 mt-3 text-xs font-semibold text-[#E9708A] hover:underline"
              >
                Browse All Collections <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
