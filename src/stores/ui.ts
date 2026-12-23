import { create } from 'zustand';
import type { Locale } from '@/lib/format';

const LOCALE_KEY = 'waffle_locale';

export type ToastVariant = 'success' | 'error' | 'warning' | 'info';

export interface ToastItem {
  id: string;
  message: string;
  variant: ToastVariant;
}

interface UiState {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  toasts: ToastItem[];
  addToast: (message: string, variant?: ToastVariant) => void;
  removeToast: (id: string) => void;
  activeWinBannerProductId: number | null;
  openWinBanner: (productId: number) => void;
  closeWinBanner: () => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  homeResetToken: number;
  triggerHomeReset: () => void;
}

function readStoredLocale(): Locale {
  try {
    const val = localStorage.getItem(LOCALE_KEY);
    return val === 'en' ? 'en' : 'am';
  } catch {
    return 'am';
  }
}

export const useUiStore = create<UiState>((set) => ({
  locale: typeof window !== 'undefined' ? readStoredLocale() : 'am',
  setLocale: (locale) => {
    try {
      localStorage.setItem(LOCALE_KEY, locale);
    } catch {
      // ignore storage errors
    }
    if (typeof document !== 'undefined') {
      document.documentElement.lang = locale;
    }
    set({ locale });
  },
  toasts: [],
  addToast: (message, variant = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    set((state) => ({
      toasts: [...state.toasts.slice(-3), { id, message, variant }],
    }));
    window.setTimeout(() => {
      set((state) => ({
        toasts: state.toasts.filter((t) => t.id !== id),
      }));
    }, 4000);
  },
  removeToast: (id) =>
    set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id),
    })),
  activeWinBannerProductId: null,
  openWinBanner: (productId) => set({ activeWinBannerProductId: productId }),
  closeWinBanner: () => set({ activeWinBannerProductId: null }),
  searchQuery: '',
  setSearchQuery: (searchQuery) => set({ searchQuery }),
  homeResetToken: 0,
  triggerHomeReset: () =>
    set((state) => ({
      searchQuery: '',
      homeResetToken: state.homeResetToken + 1,
    })),
}));
