import { http } from '@/lib/http';
import type { Category } from '@/types/models';

export const categoryService = {
  async list(): Promise<Category[]> {
    const response = await http.get('/collections/categories/records', {
      params: { perPage: 100, sort: 'sort_order' },
    });
    return response.data.items as Category[];
  },

  async getBySlug(slug: string): Promise<Category | null> {
    const response = await http.get('/collections/categories/records', {
      params: { perPage: 1, filter: `slug = "${slug}"` },
    });
    return (response.data.items?.[0] as Category) ?? null;
  },
};
