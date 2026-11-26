import { beforeEach, describe, expect, it } from 'vitest';
import { cartCount, cartLineKey, cartSubtotal, useCartStore } from './cart';
import type { CartItem } from '@/types/models';

function line(overrides: Partial<CartItem> = {}): CartItem {
  return {
    productId: 'p1',
    variantId: 'v1',
    quantity: 1,
    snapshot: {
      name: 'Atelier Tote',
      slug: 'atelier-tote',
      image: '',
      unitPrice: 28500000,
      maxQuantity: 5,
      variantLabel: 'Noir',
    },
    ...overrides,
  };
}

describe('cart store', () => {
  beforeEach(() => {
    useCartStore.setState({ items: [] });
  });

  it('adds a line and computes totals', () => {
    useCartStore.getState().add(line({ quantity: 2 }));
    const items = useCartStore.getState().items;
    expect(items).toHaveLength(1);
    expect(cartCount(items)).toBe(2);
    expect(cartSubtotal(items)).toBe(57000000);
  });

  it('merges the same product and variant', () => {
    useCartStore.getState().add(line());
    useCartStore.getState().add(line({ quantity: 2 }));
    expect(useCartStore.getState().items).toHaveLength(1);
    expect(useCartStore.getState().items[0].quantity).toBe(3);
  });

  it('treats different variants as separate lines', () => {
    useCartStore.getState().add(line());
    useCartStore.getState().add(line({ variantId: 'v2' }));
    expect(useCartStore.getState().items).toHaveLength(2);
    expect(cartLineKey('p1', 'v1')).not.toBe(cartLineKey('p1', 'v2'));
  });

  it('never exceeds available stock', () => {
    useCartStore.getState().add(line({ quantity: 4 }));
    useCartStore.getState().add(line({ quantity: 4 }));
    expect(useCartStore.getState().items[0].quantity).toBe(5);
  });

  it('updates quantity and removes at zero', () => {
    useCartStore.getState().add(line({ quantity: 2 }));
    const key = cartLineKey('p1', 'v1');
    useCartStore.getState().updateQuantity(key, 4);
    expect(useCartStore.getState().items[0].quantity).toBe(4);
    useCartStore.getState().updateQuantity(key, 0);
    expect(useCartStore.getState().items).toHaveLength(0);
  });

  it('clamps negative and over-max updates', () => {
    useCartStore.getState().add(line({ quantity: 2 }));
    const key = cartLineKey('p1', 'v1');
    useCartStore.getState().updateQuantity(key, 99);
    expect(useCartStore.getState().items[0].quantity).toBe(5);
    useCartStore.getState().updateQuantity(key, -3);
    expect(useCartStore.getState().items).toHaveLength(0);
  });

  it('removes and clears lines', () => {
    useCartStore.getState().add(line());
    useCartStore.getState().add(line({ variantId: 'v2' }));
    useCartStore.getState().remove(cartLineKey('p1', 'v1'));
    expect(useCartStore.getState().items).toHaveLength(1);
    useCartStore.getState().clear();
    expect(useCartStore.getState().items).toHaveLength(0);
  });
});
