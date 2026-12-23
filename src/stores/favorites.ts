import { create } from 'zustand';

const FAVORITES_KEY = 'waffle_favorites';

interface FavoritesState {
  ids: number[];
  toggle: (productId: number) => void;
  has: (productId: number) => boolean;
}

function readFavorites(): number[] {
  try {
    const raw = localStorage.getItem(FAVORITES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((n): n is number => typeof n === 'number')
      : [];
  } catch {
    return [];
  }
}

export const useFavoritesStore = create<FavoritesState>((set, get) => ({
  ids: typeof window !== 'undefined' ? readFavorites() : [],
  toggle: (productId) => {
    const current = get().ids;
    const next = current.includes(productId)
      ? current.filter((id) => id !== productId)
      : [...current, productId];
    try {
      localStorage.setItem(FAVORITES_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
    set({ ids: next });
  },
  has: (productId) => get().ids.includes(productId),
}));
