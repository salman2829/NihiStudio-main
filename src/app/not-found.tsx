import Link from 'next/link';
import { Sparkles, ArrowRight, Search } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="min-h-[70vh] bg-[#FAF7F5]/60 flex items-center justify-center px-4 py-16">
      <div className="max-w-lg w-full bg-white rounded-3xl p-8 sm:p-12 border border-[#EFE9E6] shadow-sm text-center space-y-5">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FDF0F3] text-[#E9708A] text-[11px] font-bold uppercase tracking-widest border border-[#F5D5DD]">
          <Sparkles className="w-3.5 h-3.5 text-[#D4AF37]" /> 404 • Page Not Found
        </div>

        <h1 className="font-serif text-4xl sm:text-5xl font-bold text-[#1A1818]">
          Lost Its Sparkle?
        </h1>

        <p className="text-xs sm:text-sm text-gray-600 leading-relaxed max-w-sm mx-auto">
          The page you&apos;re looking for may have moved or no longer exists. Explore our curated everyday jewelry collections below.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <Link
            href="/shop"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3 bg-[#1A1818] hover:bg-black text-white text-xs font-semibold uppercase tracking-widest rounded-xl transition-all shadow-md"
          >
            <Search className="w-4 h-4 text-[#E9708A]" /> Browse Jewelry
          </Link>
          <Link
            href="/"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3 bg-[#FAF7F5] hover:bg-[#FDF0F3] text-[#1A1818] text-xs font-semibold uppercase tracking-widest rounded-xl border border-[#EFE9E6] transition-all"
          >
            Return Home <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
