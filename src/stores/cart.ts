import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { CartItem } from '@/types/models';

export function cartLineKey(productId: string, variantId: string | null): string {
  return `${productId}:${variantId ?? 'default'}`;
}

interface CartState {
  items: CartItem[];
  add: (item: CartItem) => void;
  updateQuantity: (key: string, quantity: number) => void;
  remove: (key: string) => void;
  clear: () => void;
}

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      add: (item) =>
        set((state) => {
          const key = cartLineKey(item.productId, item.variantId);
          const existing = state.items.find(
            (line) => cartLineKey(line.productId, line.variantId) === key,
          );
          if (existing) {
            const max = Math.max(1, Math.min(existing.snapshot.maxQuantity, item.snapshot.maxQuantity));
            return {
              items: state.items.map((line) =>
                cartLineKey(line.productId, line.variantId) === key
                  ? {
                      ...line,
                      quantity: Math.min(max, line.quantity + item.quantity),
                      snapshot: { ...item.snapshot, maxQuantity: max },
                    }
                  : line,
              ),
            };
          }
          return {
            items: [
              ...state.items,
              {
                ...item,
                quantity: Math.min(item.quantity, Math.max(1, item.snapshot.maxQuantity)),
              },
            ],
          };
        }),
      updateQuantity: (key, quantity) =>
        set((state) => ({
          items: state.items.map((line) => {
            if (cartLineKey(line.productId, line.variantId) !== key) return line;
            const max = Math.max(1, line.snapshot.maxQuantity);
            return { ...line, quantity: Math.max(0, Math.min(max, Math.floor(quantity))) };
          }).filter((line) => line.quantity > 0),
        })),
      remove: (key) =>
        set((state) => ({
          items: state.items.filter((line) => cartLineKey(line.productId, line.variantId) !== key),
        })),
      clear: () => set({ items: [] }),
    }),
    {
      name: 'omaha.cart.v1',
      version: 1,
      partialize: (state) => ({ items: state.items }),
    },
  ),
);

export function cartCount(items: CartItem[]): number {
  return items.reduce((total, item) => total + item.quantity, 0);
}

export function cartSubtotal(items: CartItem[]): number {
  return items.reduce((total, item) => total + item.snapshot.unitPrice * item.quantity, 0);
}
