'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { AlertTriangle, RefreshCw, ArrowRight } from 'lucide-react';

export default function Error({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  useEffect(() => {
    console.error('Storefront error boundary caught:', error);
  }, [error]);

  return (
    <div className="min-h-[65vh] bg-[#FAF7F5]/60 flex items-center justify-center px-4 py-16">
      <div className="max-w-lg w-full bg-white rounded-3xl p-8 sm:p-10 border border-[#EFE9E6] shadow-sm text-center space-y-5">
        <div className="w-14 h-14 rounded-full bg-[#FDF0F3] text-[#E9708A] flex items-center justify-center mx-auto">
          <AlertTriangle className="w-7 h-7" />
        </div>

        <h2 className="font-serif text-3xl font-bold text-[#1A1818]">
          Something Went Wrong
        </h2>

        <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
          We ran into a temporary issue loading this page. Please try again, or return to the homepage while we restore the connection.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => retry()}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3 bg-[#1A1818] hover:bg-black text-white text-xs font-semibold uppercase tracking-widest rounded-xl transition-all shadow-md cursor-pointer"
          >
            <RefreshCw className="w-4 h-4 text-[#E9708A]" /> Try Again
          </button>
          <Link
            href="/"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3 bg-[#FAF7F5] hover:bg-[#FDF0F3] text-[#1A1818] text-xs font-semibold uppercase tracking-widest rounded-xl border border-[#EFE9E6] transition-all"
          >
            Homepage <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
