import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { CartItem, CurrencyType, User, CustomerAddress, AppliedCoupon } from '@/lib/types';
import type { LiveStoreSettings } from '@/lib/woocommerce-settings';
import { SITE_CONFIG } from '@/config/site';

let syncInFlight = false;
let pendingSync: { cart: CartItem[]; wishlist: string[]; appliedCoupon: AppliedCoupon | null } | null = null;
let authRequestSeq = 0;

async function flushCartSync() {
  if (syncInFlight) return;
  syncInFlight = true;
  try {
    while (pendingSync) {
      const payload = pendingSync;
      pendingSync = null;
      await fetch('/api/customer/cart', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }).catch(() => {});
    }
  } finally {
    syncInFlight = false;
  }
}

function scheduleCartSync(
  user: User | null,
  cart: CartItem[],
  wishlist: string[],
  appliedCoupon: AppliedCoupon | null
) {
  if (!user) return;
  pendingSync = { cart, wishlist, appliedCoupon };
  void flushCartSync();
}

export interface ToastItem {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}

interface StoreState {
  // Toasts
  toasts: ToastItem[];
  showToast: (message: string, type?: 'success' | 'error' | 'info') => void;
  dismissToast: (id: string) => void;

  // Cart (always scoped to logged-in user; never persisted globally for guests)
  cart: CartItem[];
  cartOwnerId: string | number | null;
  isCartLoading: boolean;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  addToCart: (item: Omit<CartItem, 'id'>) => boolean;
  removeFromCart: (id: string) => void;
  updateQuantity: (id: string, delta: number) => void;
  clearCart: () => void;
  getCartTotal: () => { inr: number; usd: number };
  getCartItemCount: () => number;

  // Coupons (validated in real time against WooCommerce REST API)
  appliedCoupon: AppliedCoupon | null;
  isApplyingCoupon: boolean;
  couponFeedback: { type: 'success' | 'error'; text: string } | null;
  applyCoupon: (code: string) => Promise<boolean>;
  removeCoupon: () => void;
  clearCouponFeedback: () => void;
  revalidateCoupon: (nextCart?: CartItem[]) => Promise<void>;
  getDiscountTotal: () => { inr: number; usd: number };

  // Wishlist (always scoped to logged-in user)
  wishlist: string[]; // product IDs
  toggleWishlist: (productId: string) => boolean;
  isInWishlist: (productId: string) => boolean;

  // Currency & Geolocation
  currency: CurrencyType;
  setCurrency: (currency: CurrencyType) => void;
  country: string;
  setCountry: (country: string) => void;

  // User & Authentication
  user: User | null;
  authChecked: boolean;
  setUser: (user: User | null) => void;
  loadUserCart: (expectedUserId?: string | number) => Promise<void>;
  isAuthModalOpen: boolean;
  authModalTab: 'login' | 'register';
  setIsAuthModalOpen: (open: boolean, tab?: 'login' | 'register') => void;
  fetchCurrentUser: () => Promise<void>;
  logout: () => Promise<void>;

  // Saved Delivery Address
  savedAddress: CustomerAddress | null;
  setSavedAddress: (address: CustomerAddress | null) => void;

  // Live WooCommerce shipping & tax settings
  storeSettings: LiveStoreSettings | null;
  loadStoreSettings: () => Promise<void>;

  // Modals & UI
  isSearchOpen: boolean;
  setIsSearchOpen: (open: boolean) => void;
  isSizeModalOpen: boolean;
  setIsSizeModalOpen: (open: boolean) => void;
  sizeModalType: 'ring' | 'bangle';
  setSizeModalType: (type: 'ring' | 'bangle') => void;
}

export const useStore = create<StoreState>()(
  persist(
    (set, get) => ({
      // Toasts
      toasts: [],
      showToast: (message, type = 'success') => {
        const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        set((state) => ({ toasts: [...state.toasts.slice(-2), { id, type, message }] }));
        setTimeout(() => {
          set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) }));
        }, 3200);
      },
      dismissToast: (id) => {
        set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) }));
      },

      // Cart
      cart: [],
      cartOwnerId: null,
      isCartLoading: false,
      isCartOpen: false,
      setIsCartOpen: (open) => set({ isCartOpen: open }),
      addToCart: (item) => {
        const user = get().user;
        if (!user) {
          set({ isCartOpen: false, isAuthModalOpen: true, authModalTab: 'login' });
          return false;
        }

        const id = `${item.productId}-${item.variantId}-${item.size || 'std'}-${item.engravingText || 'none'}-${item.giftWrap ? 'gw' : 'nogw'}`;
        const existing = get().cart.find((i) => i.id === id);
        const maxStock =
          typeof item.maxStock === 'number' && item.maxStock >= 0
            ? item.maxStock
            : typeof existing?.maxStock === 'number' && existing.maxStock >= 0
            ? existing.maxStock
            : null;

        if (maxStock === 0) {
          get().showToast(`"${item.productName}" is currently out of stock.`, 'error');
          return false;
        }
        if (existing && maxStock !== null && existing.quantity + item.quantity > maxStock) {
          get().showToast(`Only ${maxStock} left in stock for "${item.productName}".`, 'error');
          return false;
        }

        const nextCart = existing
          ? get().cart.map((i) =>
              i.id === id ? { ...i, quantity: i.quantity + item.quantity, maxStock } : i
            )
          : [...get().cart, { ...item, id, maxStock }];

        set({ cart: nextCart, cartOwnerId: user.id, isCartOpen: true });
        get().showToast(`Added "${item.productName}" to your cart.`, 'success');
        scheduleCartSync(user, nextCart, get().wishlist, get().appliedCoupon);
        if (get().appliedCoupon) {
          void get().revalidateCoupon(nextCart);
        }
        return true;
      },
      removeFromCart: (id) => {
        const user = get().user;
        if (!user) {
          set({ cart: [], cartOwnerId: null, appliedCoupon: null });
          return;
        }
        const nextCart = get().cart.filter((item) => item.id !== id);
        const nextCoupon = nextCart.length === 0 ? null : get().appliedCoupon;
        set({ cart: nextCart, appliedCoupon: nextCoupon });
        if (nextCart.length === 0) {
          set({ couponFeedback: null });
        }
        get().showToast('Item removed from your cart.', 'info');
        scheduleCartSync(user, nextCart, get().wishlist, nextCoupon);
        if (nextCart.length > 0 && nextCoupon) {
          void get().revalidateCoupon(nextCart);
        }
      },
      updateQuantity: (id, delta) => {
        const user = get().user;
        if (!user) {
          set({ cart: [], cartOwnerId: null, appliedCoupon: null });
          return;
        }
        let hitStockLimit = false;
        let limitQty = 0;
        const nextCart = get()
          .cart.map((item) => {
            if (item.id === id) {
              const newQty = item.quantity + delta;
              if (
                delta > 0 &&
                typeof item.maxStock === 'number' &&
                item.maxStock >= 0 &&
                newQty > item.maxStock
              ) {
                hitStockLimit = true;
                limitQty = item.maxStock;
                return item;
              }
              return newQty > 0 ? { ...item, quantity: newQty } : null;
            }
            return item;
          })
          .filter((item): item is CartItem => item !== null);
        if (hitStockLimit) {
          get().showToast(`Only ${limitQty} available in stock.`, 'error');
          return;
        }
        const nextCoupon = nextCart.length === 0 ? null : get().appliedCoupon;
        set({ cart: nextCart, appliedCoupon: nextCoupon });
        if (nextCart.length === 0) {
          set({ couponFeedback: null });
        }
        get().showToast('Item removed from your cart.', 'info');
        scheduleCartSync(user, nextCart, get().wishlist, nextCoupon);
        if (nextCart.length > 0 && nextCoupon) {
          void get().revalidateCoupon(nextCart);
        }
      },
      clearCart: () => {
        const user = get().user;
        set({ cart: [], appliedCoupon: null, couponFeedback: null });
        if (user) {
          scheduleCartSync(user, [], get().wishlist, null);
        }
      },
      getCartTotal: () => {
        const { user, cart } = get();
        if (!user) return { inr: 0, usd: 0 };
        const giftCostINR = SITE_CONFIG.shipping.giftWrapINR;
        const giftCostUSD = SITE_CONFIG.shipping.giftWrapUSD;
        return cart.reduce(
          (acc, item) => {
            const gcINR = item.giftWrap ? giftCostINR : 0;
            const gcUSD = item.giftWrap ? giftCostUSD : 0;
            return {
              inr: acc.inr + (item.priceINR + gcINR) * item.quantity,
              usd: acc.usd + (item.priceUSD + gcUSD) * item.quantity,
            };
          },
          { inr: 0, usd: 0 }
        );
      },
      getCartItemCount: () => {
        const { user, cart } = get();
        if (!user) return 0;
        return cart.reduce((total, item) => total + item.quantity, 0);
      },

      // Coupons
      appliedCoupon: null,
      isApplyingCoupon: false,
      couponFeedback: null,
      clearCouponFeedback: () => set({ couponFeedback: null }),
      applyCoupon: async (code) => {
        const user = get().user;
        const activeCart = user ? get().cart : [];
        const clean = (code || '').trim();
        if (!user) {
          set({ isAuthModalOpen: true, authModalTab: 'login' });
          return false;
        }
        if (!clean) {
          set({ couponFeedback: { type: 'error', text: 'Please enter a coupon code.' } });
          return false;
        }
        if (activeCart.length === 0) {
          set({ couponFeedback: { type: 'error', text: 'Add items to your cart first.' } });
          return false;
        }

        set({ isApplyingCoupon: true, couponFeedback: null });
        try {
          const res = await fetch('/api/coupons/validate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              code: clean,
              items: activeCart,
              currency: get().currency,
            }),
          });
          const data = await res.json();
          if (!res.ok || !data.valid || !data.coupon) {
            set({
              isApplyingCoupon: false,
              couponFeedback: {
                type: 'error',
                text: data.error || 'Invalid or expired coupon code.',
              },
            });
            return false;
          }

          const coupon: AppliedCoupon = data.coupon;
          const savedLabel =
            get().currency === 'USD'
              ? `$${coupon.discountUSD}`
              : `₹${coupon.discountINR.toLocaleString('en-IN')}`;
          const successMsg = coupon.freeShipping && coupon.discountINR === 0
            ? `Coupon ${coupon.code} applied! Free express shipping unlocked.`
            : `Coupon ${coupon.code} applied! You saved ${savedLabel}.`;

          set({
            appliedCoupon: coupon,
            isApplyingCoupon: false,
            couponFeedback: { type: 'success', text: successMsg },
          });
          get().showToast(successMsg, 'success');
          scheduleCartSync(user, activeCart, get().wishlist, coupon);
          return true;
        } catch {
          set({
            isApplyingCoupon: false,
            couponFeedback: {
              type: 'error',
              text: 'Unable to validate coupon right now. Please try again.',
            },
          });
          return false;
        }
      },
      removeCoupon: () => {
        const user = get().user;
        set({ appliedCoupon: null, couponFeedback: null });
        get().showToast('Coupon removed.', 'info');
        if (user) {
          scheduleCartSync(user, get().cart, get().wishlist, null);
        }
      },
      revalidateCoupon: async (nextCart) => {
        const user = get().user;
        const coupon = get().appliedCoupon;
        const items = nextCart ?? get().cart;
        if (!user || !coupon) return;
        if (items.length === 0) {
          set({ appliedCoupon: null, couponFeedback: null });
          scheduleCartSync(user, [], get().wishlist, null);
          return;
        }
        try {
          const res = await fetch('/api/coupons/validate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              code: coupon.code,
              items,
              currency: get().currency,
            }),
          });
          const data = await res.json();
          if (res.ok && data.valid && data.coupon) {
            set({ appliedCoupon: data.coupon });
            scheduleCartSync(user, items, get().wishlist, data.coupon);
          } else {
            set({
              appliedCoupon: null,
              couponFeedback: {
                type: 'error',
                text: data.error || `Coupon ${coupon.code} no longer applies to your cart.`,
              },
            });
            scheduleCartSync(user, items, get().wishlist, null);
          }
        } catch {
          // Keep existing state on transient network glitch
        }
      },
      getDiscountTotal: () => {
        const { user, cart, appliedCoupon } = get();
        if (!user || cart.length === 0 || !appliedCoupon) return { inr: 0, usd: 0 };
        const totals = get().getCartTotal();
        return {
          inr: Math.min(totals.inr, Math.max(0, appliedCoupon.discountINR || 0)),
          usd: Math.min(totals.usd, Math.max(0, appliedCoupon.discountUSD || 0)),
        };
      },

      // Wishlist
      wishlist: [],
      toggleWishlist: (productId) => {
        const user = get().user;
        if (!user) {
          set({ isAuthModalOpen: true, authModalTab: 'login' });
          return false;
        }
        const current = get().wishlist;
        const exists = current.includes(productId);
        const nextWishlist = exists
          ? current.filter((id) => id !== productId)
          : [...current, productId];
        set({ wishlist: nextWishlist, cartOwnerId: user.id });
        get().showToast(exists ? 'Removed from wishlist.' : 'Saved to your wishlist.', 'info');
        scheduleCartSync(user, get().cart, nextWishlist, get().appliedCoupon);
        return true;
      },
      isInWishlist: (productId) => {
        const { user, wishlist } = get();
        if (!user) return false;
        return wishlist.includes(productId);
      },

      // Currency & Country
      currency: 'INR',
      setCurrency: (currency) => set({ currency }),
      country: 'India',
      setCountry: (country) => {
        const currency = country === 'United States' ? 'USD' : 'INR';
        set({ country, currency });
      },

      // User & Authentication
      user: null,
      authChecked: false,
      setUser: (user) => {
        if (!user) {
          pendingSync = null;
          set({
            user: null,
            cart: [],
            wishlist: [],
            appliedCoupon: null,
            couponFeedback: null,
            savedAddress: null,
            cartOwnerId: null,
            isCartLoading: false,
          });
          return;
        }
        const prevOwner = get().cartOwnerId;
        const switchingAccount = prevOwner !== null && String(prevOwner) !== String(user.id);
        if (switchingAccount || prevOwner === null) {
          pendingSync = null;
          set({
            user,
            cart: [],
            wishlist: [],
            appliedCoupon: null,
            couponFeedback: null,
            savedAddress: null,
            cartOwnerId: user.id,
          });
          void get().loadUserCart(user.id);
        } else {
          set({ user });
        }
      },
      loadUserCart: async (expectedUserId) => {
        const activeUser = get().user;
        const targetId = expectedUserId ?? activeUser?.id;
        if (!activeUser || !targetId) {
          set({ cart: [], wishlist: [], appliedCoupon: null, cartOwnerId: null, isCartLoading: false });
          return;
        }

        const seq = ++authRequestSeq;
        set({ isCartLoading: true });
        try {
          const res = await fetch('/api/customer/cart', { cache: 'no-store' });
          if (seq !== authRequestSeq) return;
          const currentUser = get().user;
          if (!currentUser || String(currentUser.id) !== String(targetId)) return;

          if (res.ok) {
            const data = await res.json();
            const loadedCart = Array.isArray(data.cart) ? data.cart : [];
            const loadedCoupon = data.appliedCoupon && loadedCart.length > 0 ? data.appliedCoupon : null;
            set({
              cart: loadedCart,
              wishlist: Array.isArray(data.wishlist) ? data.wishlist : [],
              appliedCoupon: loadedCoupon,
              cartOwnerId: currentUser.id,
              isCartLoading: false,
            });
            if (loadedCoupon) {
              void get().revalidateCoupon(loadedCart);
            }
          } else if (res.status === 401) {
            set({
              user: null,
              cart: [],
              wishlist: [],
              appliedCoupon: null,
              savedAddress: null,
              cartOwnerId: null,
              isCartLoading: false,
            });
          } else {
            set({ isCartLoading: false });
          }
        } catch {
          if (seq === authRequestSeq) {
            set({ isCartLoading: false });
          }
        }
      },
      isAuthModalOpen: false,
      authModalTab: 'login',
      setIsAuthModalOpen: (open, tab = 'login') =>
        set({ isAuthModalOpen: open, authModalTab: tab }),
      fetchCurrentUser: async () => {
        try {
          const res = await fetch('/api/auth/me', { cache: 'no-store' });
          if (res.ok) {
            const data = await res.json();
            if (data.user) {
              set({ user: data.user, authChecked: true });
              await get().loadUserCart(data.user.id);
              return;
            }
          }
          pendingSync = null;
          set({
            user: null,
            authChecked: true,
            cart: [],
            wishlist: [],
            appliedCoupon: null,
            couponFeedback: null,
            savedAddress: null,
            cartOwnerId: null,
            isCartLoading: false,
          });
        } catch {
          pendingSync = null;
          set({
            user: null,
            authChecked: true,
            cart: [],
            wishlist: [],
            appliedCoupon: null,
            couponFeedback: null,
            savedAddress: null,
            cartOwnerId: null,
            isCartLoading: false,
          });
        }
      },
      logout: async () => {
        try {
          await flushCartSync();
          await fetch('/api/auth/logout', { method: 'POST' });
        } catch {
          // Proceed with clearing client state
        }
        pendingSync = null;
        authRequestSeq++;
        set({
          user: null,
          cart: [],
          wishlist: [],
          appliedCoupon: null,
          couponFeedback: null,
          savedAddress: null,
          cartOwnerId: null,
          isCartOpen: false,
          isCartLoading: false,
        });
      },

      // Saved Address
      savedAddress: null,
      setSavedAddress: (address) => set({ savedAddress: address }),

      // Live WooCommerce Shipping & Tax Settings
      storeSettings: null,
      loadStoreSettings: async () => {
        try {
          const res = await fetch('/api/store/settings', { cache: 'no-store' });
          if (res.ok) {
            const data = (await res.json()) as LiveStoreSettings;
            set({ storeSettings: data });
          }
        } catch {
          // Falls back cleanly to SITE_CONFIG defaults
        }
      },

      // Modals
      isSearchOpen: false,
      setIsSearchOpen: (open) => set({ isSearchOpen: open }),
      isSizeModalOpen: false,
      setIsSizeModalOpen: (open) => set({ isSizeModalOpen: open }),
      sizeModalType: 'ring',
      setSizeModalType: (type) => set({ sizeModalType: type }),
    }),
    {
      name: 'nihi-studio-storage',
      version: 2,
      partialize: (state) => ({
        currency: state.currency,
        country: state.country,
      }),
      migrate: (persistedState: unknown) => {
        const s = (persistedState && typeof persistedState === 'object' ? persistedState : {}) as {
          currency?: string;
          country?: string;
        };
        return {
          currency: s.currency === 'USD' ? 'USD' : 'INR',
          country: s.country === 'United States' ? 'United States' : 'India',
        };
      },
    }
  )
);
