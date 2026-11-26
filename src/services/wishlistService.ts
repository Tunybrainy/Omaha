import { http } from '@/lib/http';
import { escapeFilter } from './mappers';
import type { WishlistItem } from '@/types/models';

export const wishlistService = {
  async list(): Promise<WishlistItem[]> {
    const response = await http.get('/collections/wishlist_items/records', {
      params: { perPage: 100, sort: '-created', expand: 'product,product.category' },
    });
    return response.data.items as WishlistItem[];
  },

  async add(userId: string, productId: string): Promise<WishlistItem> {
    const response = await http.post('/collections/wishlist_items/records', {
      user: userId,
      product: productId,
    });
    return response.data as WishlistItem;
  },

  async removeByProduct(userId: string, productId: string): Promise<void> {
    const response = await http.get('/collections/wishlist_items/records', {
      params: {
        perPage: 1,
        filter: `user = "${escapeFilter(userId)}" && product = "${escapeFilter(productId)}"`,
      },
    });
    const item = response.data.items?.[0] as WishlistItem | undefined;
    if (item) await http.delete(`/collections/wishlist_items/records/${item.id}`);
  },

  async ids(): Promise<Set<string>> {
    const response = await http.get('/collections/wishlist_items/records', {
      params: { perPage: 200, fields: 'id,product' },
    });
    return new Set((response.data.items as WishlistItem[]).map((item) => item.product));
  },
};
