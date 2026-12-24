'use client';

import React, { useState, use, useRef } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useParams, notFound } from 'next/navigation';
import {
  Heart,
  Star,
  ShieldCheck,
  Truck,
  RotateCcw,
  Sparkles,
  ChevronRight,
  Gift,
  Ruler,
  Check,
  ShoppingBag,
  Zap,
  ChevronDown,
  Info,
} from 'lucide-react';
import { Product } from '@/lib/types';
import { useStore } from '@/store/useStore';

export default function ProductDetailPage() {
  const params = useParams();
  const rawSlug = params?.slug;
  const slug = Array.isArray(rawSlug) ? rawSlug[0] : rawSlug || '';

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  React.useEffect(() => {
    if (!slug) return;
    let active = true;
    async function fetchProduct() {
      setLoading(true);
      setLoadError(null);
      try {
        const res = await fetch(`/api/products/${encodeURIComponent(slug)}`, { cache: 'no-store' });
        if (res.status === 404) {
          if (active) setProduct(null);
          return;
        }
        if (!res.ok) {
          throw new Error('Failed to load product');
        }
        const data = await res.json();
        if (active && data.product) {
          setProduct(data.product);
        }
      } catch {
        if (active) setLoadError('Unable to load product details right now. Please refresh.');
      } finally {
        if (active) setLoading(false);
      }
    }
    void fetchProduct();
    return () => {
      active = false;
    };
  }, [slug]);

  const {
    currency,
    addToCart,
    toggleWishlist,
    isInWishlist,
    setIsSizeModalOpen,
    setSizeModalType,
    user,
    setIsAuthModalOpen,
  } = useStore();

  const [selectedVariantIndex, setSelectedVariantIndex] = useState(0);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [selectedSize, setSelectedSize] = useState<string>('');
  const [customEngraving, setCustomEngraving] = useState('');
  const [enableEngraving, setEnableEngraving] = useState(false);
  const [giftWrap, setGiftWrap] = useState(false);
  const [pincode, setPincode] = useState('');
  const [pincodeStatus, setPincodeStatus] = useState<string | null>(null);
  const [isPriceAccordionOpen, setIsPriceAccordionOpen] = useState(false);
  const [isAddedToCart, setIsAddedToCart] = useState(false);
  const [zoomStyle, setZoomStyle] = useState<React.CSSProperties>({ display: 'none' });
  const imageContainerRef = useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (product?.hasSizes && product?.availableSizes?.[0]) {
      setSelectedSize(product.availableSizes[0]);
    }
  }, [product]);

  if (!product) {
    if (loading) {
      return (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 animate-pulse">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            <div className="lg:col-span-5 aspect-square bg-[#FAF7F5] rounded-3xl" />
            <div className="lg:col-span-7 space-y-4 py-4">
              <div className="h-4 w-32 bg-[#FAF7F5] rounded" />
              <div className="h-9 w-3/4 bg-[#FAF7F5] rounded-xl" />
              <div className="h-5 w-1/2 bg-[#FAF7F5] rounded" />
              <div className="h-24 w-full bg-[#FAF7F5] rounded-2xl mt-4" />
              <div className="h-14 w-full bg-[#FAF7F5] rounded-2xl" />
            </div>
          </div>
        </div>
      );
    }
    if (loadError) {
      return (
        <div className="min-h-[60vh] flex flex-col items-center justify-center px-4 text-center space-y-4">
          <p className="text-lg font-serif font-semibold text-gray-900">{loadError}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="px-6 py-2.5 bg-[#1A1818] text-white text-xs font-semibold uppercase tracking-wider rounded-xl cursor-pointer"
          >
            Retry
          </button>
        </div>
      );
    }
    notFound();
  }

  const selectedVariant = product.variants?.[selectedVariantIndex] || product.variants?.[0];
  const isOutOfStock = !selectedVariant?.inStock;
  const images = (selectedVariant?.images && selectedVariant.images.length > 0) ? selectedVariant.images : [product.featuredImage];
  const currentImage = images[selectedImageIndex] || images[0];

  const isWishlisted = isInWishlist(product.id);

  // Prices
  const price = currency === 'INR' ? selectedVariant.priceINR : selectedVariant.priceUSD;
  const originalPrice = currency === 'INR' ? selectedVariant.originalPriceINR : selectedVariant.originalPriceUSD;
  const giftWrapCost = giftWrap ? (currency === 'INR' ? 199 : 3) : 0;
  const discountPercent = Math.round(((originalPrice - price) / originalPrice) * 100);

  // Image Magnifier Handlers
  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!imageContainerRef.current) return;
    const { left, top, width, height } = imageContainerRef.current.getBoundingClientRect();
    const x = ((e.clientX - left) / width) * 100;
    const y = ((e.clientY - top) / height) * 100;

    setZoomStyle({
      display: 'block',
      backgroundImage: `url(${currentImage})`,
      backgroundPosition: `${x}% ${y}%`,
      backgroundSize: '250%',
    });
  };

  const handleMouseLeave = () => {
    setZoomStyle({ display: 'none' });
  };

  const handlePincodeCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = pincode.trim();
    if (/^\d{6}$/.test(cleaned)) {
      setPincodeStatus('Checking courier serviceability...');
      try {
        const res = await fetch(`/api/shiprocket/check-serviceability?pincode=${encodeURIComponent(cleaned)}`);
        const data = await res.json();
        if (res.ok && data.serviceable) {
          setPincodeStatus(`Express Delivery available (${data.estimatedDeliveryDays || '3–5 business days'}) • Insured shipping`);
          return;
        }
        if (data.serviceable === false && data.message) {
          setPincodeStatus(data.message);
          return;
        }
      } catch {
        // Fallback estimate on transient API failure
      }
      setPincodeStatus(`Express Delivery estimated within 3–5 business days.`);
    } else if (/^\d{5}(-\d{4})?$/.test(cleaned)) {
      setPincodeStatus('International US Express Delivery available (estimated 5–8 business days).');
    } else {
      setPincodeStatus('Please enter a valid 6-digit Indian PIN code or 5-digit US ZIP code.');
    }
  };

  const handleAddToCart = (): boolean => {
    if (isOutOfStock) return false;
    const added = addToCart({
      productId: product.id,
      productName: product.name,
      slug: product.slug,
      variantId: selectedVariant.id,
      variationId: selectedVariant.variationId,
      variantName: selectedVariant.name,
      image: currentImage,
      size: product.hasSizes ? selectedSize : undefined,
      engravingText: enableEngraving && customEngraving.trim() ? customEngraving.trim() : undefined,
      giftWrap,
      priceINR: selectedVariant.priceINR,
      priceUSD: selectedVariant.priceUSD,
      quantity: 1,
      maxStock: selectedVariant.manageStock ? selectedVariant.stockQuantity : null,
    });

    if (!added) return false;
    setIsAddedToCart(true);
    setTimeout(() => setIsAddedToCart(false), 2500);
    return true;
  };

  const openSizeGuide = () => {
    setSizeModalType(product.sizeType === 'bangle' ? 'bangle' : 'ring');
    setIsSizeModalOpen(true);
  };

  return (
    <div className="bg-white min-h-screen py-6 sm:py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Breadcrumb Navigation */}
        <nav className="flex items-center gap-2 text-xs text-gray-500 mb-6 overflow-x-auto no-scrollbar">
          <Link href="/" className="hover:text-gray-900 transition-colors">Home</Link>
          <ChevronRight className="w-3.5 h-3.5" />
          <Link href="/shop" className="hover:text-gray-900 transition-colors">Shop</Link>
          <ChevronRight className="w-3.5 h-3.5" />
          <Link href={`/shop?category=${product.category}`} className="hover:text-gray-900 transition-colors">{product.category}</Link>
          <ChevronRight className="w-3.5 h-3.5" />
          <span className="text-gray-900 font-medium truncate">{product.name}</span>
        </nav>

        {/* Product Grid Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Left Column: Image Gallery with Magnifier Zoom */}
          <div className="lg:col-span-5 flex flex-col-reverse sm:flex-row gap-4">
            {/* Thumbnails list */}
            <div className="flex sm:flex-col gap-2.5 overflow-x-auto sm:overflow-y-auto no-scrollbar shrink-0 justify-center sm:justify-start">
              {images.map((img: string, idx: number) => (
                <button
                  key={idx}
                  onClick={() => setSelectedImageIndex(idx)}
                  className={`relative w-14 h-14 sm:w-16 sm:h-16 rounded-xl overflow-hidden bg-[#FAF7F5] border-2 transition-all shrink-0 ${
                    selectedImageIndex === idx
                      ? 'border-[#E9708A] shadow-md scale-95'
                      : 'border-transparent hover:border-gray-300 opacity-80 hover:opacity-100'
                  }`}
                >
                  <Image src={img} alt={`View ${idx + 1}`} fill className="object-cover" />
                </button>
              ))}
            </div>

            {/* Main Interactive Magnifier View */}
            <div className="flex-1 relative aspect-square w-full sm:max-w-md rounded-3xl overflow-hidden bg-[#FAF7F5] border border-[#EFE9E6] mx-auto sm:mx-0 shadow-xs">
              <div
                ref={imageContainerRef}
                onMouseMove={handleMouseMove}
                onMouseLeave={handleMouseLeave}
                className="relative w-full h-full cursor-crosshair overflow-hidden group"
              >
                <Image
                  src={currentImage}
                  alt={product.name}
                  fill
                  priority
                  className="object-cover object-center"
                />

                {/* Magnified Hover Layer */}
                <div
                  className="absolute inset-0 pointer-events-none rounded-3xl transition-opacity duration-150 shadow-2xl hidden sm:block"
                  style={zoomStyle}
                />

                {/* Hover hint */}
                <div className="absolute bottom-3 right-3 px-3 py-1 bg-black/60 backdrop-blur-md rounded-full text-[10px] text-white font-medium pointer-events-none group-hover:opacity-0 transition-opacity hidden sm:block">
                  🔍 Roll cursor to zoom in
                </div>
              </div>

              {/* Wishlist Button */}
              <button
                onClick={() => toggleWishlist(product.id)}
                aria-label="Wishlist toggle"
                className="absolute top-4 right-4 p-2.5 rounded-full bg-white/90 backdrop-blur-md shadow-md text-gray-700 hover:text-[#E9708A] transition-all z-20"
              >
                <Heart className={`w-5 h-5 ${isWishlisted ? 'fill-[#E9708A] text-[#E9708A]' : ''}`} />
              </button>

              {/* Badges */}
              <div className="absolute top-4 left-4 flex flex-col gap-1.5 z-20">
                {isOutOfStock ? (
                  <span className="px-3 py-1 text-xs font-bold uppercase tracking-wider bg-gray-800 text-white rounded-md shadow-sm">
                    Out of Stock
                  </span>
                ) : product.badge ? (
                  <span className="px-3 py-1 text-xs font-bold uppercase tracking-wider bg-[#1A1818] text-white rounded-md shadow-sm">
                    {product.badge}
                  </span>
                ) : null}
                {product.hallmark && (
                  <span className="px-2.5 py-0.5 text-[11px] font-bold bg-[#FAF7F5] text-[#D4AF37] border border-amber-200 rounded-md">
                    {product.hallmark}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Right Column: Details & Customizer */}
          <div className="lg:col-span-7 space-y-6">
            {/* Title & Ratings */}
            <div className="space-y-2 border-b border-gray-100 pb-4">
              <div className="flex items-center gap-2">
                <span className="text-xs uppercase tracking-widest font-semibold text-[#E9708A]">
                  {product.metal}
                </span>
                <span className="text-gray-300">•</span>
                <span className="text-xs text-gray-500 font-mono">SKU: {selectedVariant.sku}</span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-serif font-semibold text-gray-900 leading-snug">
                {product.name}
              </h1>

              <p className="text-xs sm:text-sm text-gray-500">{product.subtitle}</p>

              {/* Rating pill */}
              {product.rating > 0 && product.reviewCount > 0 ? (
                <div className="flex items-center gap-2 pt-1">
                  <div className="flex items-center gap-1 bg-[#FAF7F5] px-2 py-1 rounded-md text-xs font-bold text-gray-800 border border-gray-200">
                    <Star className="w-3.5 h-3.5 fill-[#D4AF37] text-[#D4AF37]" />
                    <span>{product.rating}</span>
                  </div>
                  <span className="text-xs text-gray-500 underline font-medium">
                    {product.reviewCount} Customer Reviews
                  </span>
                </div>
              ) : (
                <div className="flex items-center gap-2 pt-1">
                  <div className="flex items-center gap-0.5">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className="w-3.5 h-3.5 stroke-gray-300 text-gray-300" />
                    ))}
                  </div>
                  <span className="text-xs text-gray-500">Customer reviews coming soon</span>
                </div>
              )}
            </div>

            {/* Price Box */}
            <div className="bg-[#FAF7F5] p-4 rounded-2xl border border-[#EFE9E6] space-y-1">
              <div className="flex items-baseline gap-3">
                <span className="text-2xl sm:text-3xl font-serif font-bold text-gray-900">
                  {currency === 'INR' ? `₹${price.toLocaleString('en-IN')}` : `$${price}`}
                </span>
                {originalPrice > price && (
                  <span className="text-base text-gray-400 line-through">
                    {currency === 'INR' ? `₹${originalPrice.toLocaleString('en-IN')}` : `$${originalPrice}`}
                  </span>
                )}
                {discountPercent > 0 && (
                  <span className="px-2 py-0.5 text-xs font-bold bg-[#FDF0F3] text-[#C94D6A] rounded-md border border-rose-200">
                    Save {discountPercent}%
                  </span>
                )}
              </div>
              <p className="text-[11px] text-gray-500">
                Inclusive of all applicable taxes. Express insured delivery across India &amp; US.
              </p>
            </div>

            {/* Metal Swatch Selector */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold uppercase tracking-wider text-gray-700">
                  Color / Finish: <strong className="text-gray-900">{selectedVariant.name}</strong>
                </span>
                {isOutOfStock ? (
                  <span className="text-rose-700 font-semibold">Out of Stock</span>
                ) : selectedVariant.manageStock && typeof selectedVariant.stockQuantity === 'number' && selectedVariant.stockQuantity <= 5 ? (
                  <span className="text-amber-700 font-semibold flex items-center gap-1">
                    <Check className="w-3 h-3" /> Only {selectedVariant.stockQuantity} left in stock
                  </span>
                ) : (
                  <span className="text-emerald-700 font-semibold flex items-center gap-1">
                    <Check className="w-3 h-3" /> In Stock &amp; Ready to Ship
                  </span>
                )}
              </div>

              <div className="flex items-center gap-3">
                {product.variants.map((v: any, idx: number) => (
                  <button
                    key={v.id}
                    onClick={() => {
                      setSelectedVariantIndex(idx);
                      setSelectedImageIndex(0);
                    }}
                    className={`flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-semibold transition-all ${
                      selectedVariantIndex === idx
                        ? 'border-[#E9708A] bg-[#FDF0F3] text-[#C94D6A] shadow-xs'
                        : 'border-gray-200 bg-white text-gray-700 hover:border-gray-300'
                    }`}
                  >
                    <span
                      className="w-3.5 h-3.5 rounded-full border border-gray-300"
                      style={{ backgroundColor: v.colorHex }}
                    />
                    <span>{v.name}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Size Selector & Ring Size Modal Trigger */}
            {product.hasSizes && product.availableSizes && (
              <div className="space-y-2 pt-2 border-t border-gray-100">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold uppercase tracking-wider text-gray-700">Select Size</span>
                  <button
                    onClick={openSizeGuide}
                    className="inline-flex items-center gap-1 text-[#E9708A] hover:underline font-semibold"
                  >
                    <Ruler className="w-3.5 h-3.5" /> Find My Size Guide
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {product.availableSizes.map((s: string) => (
                    <button
                      key={s}
                      onClick={() => setSelectedSize(s)}
                      className={`py-2 px-2 rounded-xl text-xs font-semibold transition-all text-center border ${
                        selectedSize === s
                          ? 'border-[#1A1818] bg-[#1A1818] text-white shadow-sm'
                          : 'border-gray-200 bg-white text-gray-700 hover:border-gray-400'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Custom Engraving Add-On with Live Visual Mockup Preview */}
            {product.allowsEngraving && (
              <div className="p-4 rounded-2xl bg-[#FAF7F5] border border-[#EFE9E6] space-y-3">
                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-gray-900 uppercase tracking-wide">
                    <input
                      type="checkbox"
                      checked={enableEngraving}
                      onChange={(e) => setEnableEngraving(e.target.checked)}
                      className="accent-[#E9708A] w-4 h-4 rounded"
                    />
                    <span>Add Free Personalized Engraving</span>
                  </label>
                  <span className="text-[10px] font-bold text-[#E9708A] bg-rose-50 px-2 py-0.5 rounded uppercase">
                    Complimentary
                  </span>
                </div>

                {enableEngraving && (
                  <div className="space-y-2 pt-1 animate-fadeIn">
                    <div className="relative">
                      <input
                        type="text"
                        maxLength={product.engravingMaxChars || 12}
                        value={customEngraving}
                        onChange={(e) => setCustomEngraving(e.target.value.toUpperCase())}
                        placeholder="ENTER INITIALS OR DATE (e.g. A & S)"
                        className="w-full px-3 py-2 bg-white border border-gray-300 rounded-xl text-xs font-mono tracking-widest uppercase focus:outline-none focus:border-[#E9708A]"
                      />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] text-gray-400 font-mono">
                        {customEngraving.length}/{product.engravingMaxChars || 12}
                      </span>
                    </div>

                    {/* Live Visual Preview on Ring/Plate */}
                    <div className="p-3 rounded-xl bg-gradient-to-r from-gray-200 via-gray-100 to-gray-200 border border-gray-300 text-center shadow-inner">
                      <p className="text-[10px] text-gray-500 uppercase tracking-widest font-semibold mb-1">
                        Laser Engraving Live Preview
                      </p>
                      <div className="h-7 flex items-center justify-center bg-gradient-to-r from-neutral-300 via-stone-200 to-neutral-300 rounded px-4">
                        <span className="font-serif italic text-gray-800 text-sm tracking-[0.2em] select-none font-bold drop-shadow-xs">
                          {customEngraving ? `✦ ${customEngraving} ✦` : '✦ YOUR TEXT HERE ✦'}
                        </span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Gift Wrap Add-On */}
            <div className="p-4 rounded-2xl bg-white border border-[#EFE9E6] flex items-center justify-between">
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={giftWrap}
                  onChange={(e) => setGiftWrap(e.target.checked)}
                  className="accent-[#E9708A] w-4 h-4 rounded"
                />
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-bold text-gray-900">
                    <Gift className="w-3.5 h-3.5 text-[#E9708A]" />
                    <span>Luxury Velvet Gift Box & Wax Sealed Letter</span>
                  </div>
                  <p className="text-[11px] text-gray-500">
                    Hand-calligraphed card sealed with authentic metallic wax stamp
                  </p>
                </div>
              </label>
              <span className="text-xs font-bold text-gray-800 shrink-0">
                +{currency === 'INR' ? '₹199' : '$3'}
              </span>
            </div>

            {/* Action Buttons (Add to Cart & Buy Now) */}
            <div className="space-y-2.5 pt-2">
              <button
                onClick={handleAddToCart}
                disabled={isOutOfStock}
                className={`w-full py-4 px-6 rounded-2xl text-xs sm:text-sm font-semibold uppercase tracking-widest flex items-center justify-center gap-2 shadow-lg transition-all ${
                  isOutOfStock
                    ? 'bg-gray-300 text-gray-600 cursor-not-allowed shadow-none'
                    : isAddedToCart
                    ? 'bg-emerald-600 text-white shadow-emerald-600/30'
                    : 'bg-[#1A1818] hover:bg-black text-white hover:shadow-xl cursor-pointer'
                }`}
              >
                {isOutOfStock ? (
                  <span>Currently Out of Stock</span>
                ) : isAddedToCart ? (
                  <>
                    <Check className="w-4 h-4" /> Added to Shopping Box!
                  </>
                ) : (
                  <>
                    <ShoppingBag className="w-4 h-4 text-[#E9708A]" /> Add to Shopping Box
                  </>
                )}
              </button>

              {!isOutOfStock && (
              <Link
                href={user ? '/checkout' : '#'}
                onClick={(e) => {
                  if (!user) {
                    e.preventDefault();
                    setIsAuthModalOpen(true, 'login');
                    return;
                  }
                  handleAddToCart();
                }}
                className="w-full py-3.5 px-6 rounded-2xl text-xs sm:text-sm font-semibold uppercase tracking-widest flex items-center justify-center gap-2 bg-[#E9708A] hover:bg-[#C94D6A] text-white shadow-md transition-all"
              >
                <Zap className="w-4 h-4" /> {user ? '1-Click Fast Checkout' : '⚡ Sign In / Register to Checkout'}
              </Link>
              )}
            </div>

            {/* Pincode / Zip Code Estimator */}
            <div className="pt-3 border-t border-gray-100">
              <form onSubmit={handlePincodeCheck} className="space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-gray-700 block">
                  Check Delivery Time & Pincode Availability
                </label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Truck className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={pincode}
                      onChange={(e) => setPincode(e.target.value)}
                      placeholder="Enter 6-digit PIN code (e.g. 560001 or 10001)"
                      className="w-full pl-10 pr-3 py-2.5 bg-[#FAF7F5] border border-gray-200 rounded-xl text-xs text-gray-900 focus:outline-none focus:border-[#E9708A]"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-5 py-2.5 bg-gray-900 text-white text-xs font-semibold uppercase rounded-xl hover:bg-black transition-colors shrink-0"
                  >
                    Check
                  </button>
                </div>
                {pincodeStatus && (
                  <p className="text-xs font-medium text-emerald-700 pt-1 animate-fadeIn">
                    {pincodeStatus}
                  </p>
                )}
              </form>
            </div>

            {/* Price Transparency Accordion */}
            <div className="border border-[#EFE9E6] rounded-2xl overflow-hidden">
              <button
                onClick={() => setIsPriceAccordionOpen(!isPriceAccordionOpen)}
                className="w-full p-4 bg-[#FAF7F5] flex items-center justify-between text-left text-xs font-bold uppercase tracking-wider text-gray-900"
              >
                <div className="flex items-center gap-2">
                  <Info className="w-4 h-4 text-[#D4AF37]" />
                  <span>Transparent Price Breakup</span>
                </div>
                <ChevronDown
                  className={`w-4 h-4 text-gray-500 transition-transform ${
                    isPriceAccordionOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {isPriceAccordionOpen && (
                <div className="p-4 bg-white text-xs text-gray-600 space-y-2 animate-fadeIn">
                  <div className="flex items-center justify-between pb-1 border-b border-gray-100">
                    <span>Metal Value ({product.priceBreakdown.metalType})</span>
                    <span className="font-semibold text-gray-900">
                      ₹{product.priceBreakdown.metalCostINR.toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="flex items-center justify-between pb-1 border-b border-gray-100">
                    <span>Gemstone / Stones ({product.priceBreakdown.gemstoneDescription})</span>
                    <span className="font-semibold text-gray-900">
                      ₹{product.priceBreakdown.gemstoneCostINR.toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="flex items-center justify-between pb-1 border-b border-gray-100">
                    <span>Artisan Handcrafting & Making Charges</span>
                    <span className="font-semibold text-gray-900">
                      ₹{product.priceBreakdown.makingChargesINR.toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="flex items-center justify-between pb-1 border-b border-gray-100">
                    <span>GST (3% Government Tax)</span>
                    <span className="font-semibold text-gray-900">
                      ₹{product.priceBreakdown.gstINR.toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="flex items-center justify-between pt-1 font-bold text-gray-900">
                    <span>Total Net Price</span>
                    <span className="text-sm text-[#E9708A]">
                      ₹{product.priceBreakdown.totalINR.toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Quality & Service Assurances */}
            <div className="grid grid-cols-2 gap-3 pt-2 text-xs text-gray-700">
              <div className="flex items-center gap-2 p-3 rounded-xl bg-[#FAF7F5] border border-gray-100">
                <RotateCcw className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>7-Day Returns</span>
              </div>
              <div className="flex items-center gap-2 p-3 rounded-xl bg-[#FAF7F5] border border-gray-100">
                <ShieldCheck className="w-4 h-4 text-[#E9708A] shrink-0" />
                <span>Express Insured Delivery</span>
              </div>
            </div>
          </div>
        </div>

        {/* Product Details & Customer Reviews Section */}
        <div className="mt-16 pt-12 border-t border-gray-200">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            {/* Description & Specifications */}
            <div className="lg:col-span-7 space-y-6">
              <h2 className="text-2xl font-serif font-semibold text-gray-900">
                Product Story & Craftsmanship
              </h2>
              <p className="text-sm text-gray-600 leading-relaxed font-light">
                {product.description}
              </p>

              <div className="space-y-3 pt-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-gray-900">
                  Key Specifications:
                </h3>
                <ul className="space-y-2">
                  {product.details.map((detail: string, idx: number) => (
                    <li key={idx} className="flex items-start gap-2.5 text-xs text-gray-700">
                      <Sparkles className="w-3.5 h-3.5 text-[#D4AF37] shrink-0 mt-0.5" />
                      <span>{detail}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Customer Reviews List */}
            <div className="lg:col-span-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-2xl font-serif font-semibold text-gray-900">
                  Customer Reviews
                </h2>
                {product.rating > 0 && product.reviewCount > 0 && (
                  <div className="flex items-center gap-1 text-xs font-bold text-gray-900 bg-[#FAF7F5] px-2 py-1 rounded">
                    <Star className="w-3.5 h-3.5 fill-[#D4AF37] text-[#D4AF37]" />
                    <span>{product.rating} / 5</span>
                  </div>
                )}
              </div>

              <div className="space-y-3">
                {product.reviews.length === 0 ? (
                  <div className="p-6 rounded-2xl bg-[#FAF7F5] border border-[#EFE9E6] text-center space-y-2">
                    <div className="flex items-center justify-center gap-1">
                      {[...Array(5)].map((_, i) => (
                        <Star key={i} className="w-4 h-4 stroke-gray-300 text-gray-300" />
                      ))}
                    </div>
                    <p className="text-xs font-semibold text-gray-800">Customer reviews coming soon</p>
                    <p className="text-[11px] text-gray-500">Be the first to share your experience after receiving this piece.</p>
                  </div>
                ) : product.reviews.map((rev: any) => (
                  <div
                    key={rev.id}
                    className="p-4 rounded-2xl bg-[#FAF7F5] border border-[#EFE9E6] space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-gray-900">{rev.author}</span>
                        {rev.verified && (
                          <span className="text-[10px] text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded font-medium">
                            Verified
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] text-gray-400">{rev.date}</span>
                    </div>

                    <div className="flex gap-0.5">
                      {[...Array(rev.rating)].map((_, i) => (
                        <Star key={i} className="w-3 h-3 fill-[#D4AF37] text-[#D4AF37]" />
                      ))}
                    </div>

                    <h4 className="text-xs font-semibold text-gray-900">{rev.title}</h4>
                    <p className="text-xs text-gray-600 leading-relaxed font-light">{rev.comment}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Flipkart-Style Sticky Mobile Action Bar */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 bg-white/95 backdrop-blur-md border-t border-gray-200 p-2.5 sm:p-3 flex items-center gap-2.5 z-40 shadow-2xl">
        <button
          onClick={handleAddToCart}
          disabled={isOutOfStock}
          className={`flex-1 py-3 px-3 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-md transition-all ${
            isOutOfStock
              ? 'bg-gray-300 text-gray-600 cursor-not-allowed shadow-none'
              : isAddedToCart
              ? 'bg-emerald-600 text-white shadow-emerald-600/30'
              : 'bg-[#1A1818] text-white hover:bg-black'
          }`}
        >
          {isOutOfStock ? (
            <span>Out of Stock</span>
          ) : isAddedToCart ? (
            <>
              <Check className="w-4 h-4" /> Added!
            </>
          ) : (
            <>
              <ShoppingBag className="w-4 h-4 text-[#E9708A]" /> Add to Box
            </>
          )}
        </button>

        {!isOutOfStock && (
        <Link
          href={user ? '/checkout' : '#'}
          onClick={(e) => {
            if (!user) {
              e.preventDefault();
              setIsAuthModalOpen(true, 'login');
              return;
            }
            handleAddToCart();
          }}
          className="flex-1 py-3 px-3 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 bg-[#E9708A] hover:bg-[#C94D6A] text-white shadow-md text-center"
        >
          <Zap className="w-4 h-4" /> {user ? '1-Click Buy' : 'Sign In to Buy'}
        </Link>
        )}
      </div>
    </div>
  );
}
