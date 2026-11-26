import { http } from '@/lib/http';
import { escapeFilter, toPaginated } from './mappers';
import type { Paginated, ProductFacets, ProductQuery, ProductSort } from '@/types/api';
import type { Product, ProductVariant } from '@/types/models';

const SORTS: Record<ProductSort, string> = {
  featured: '-featured,-created',
  newest: '-created',
  'price-asc': 'price',
  'price-desc': '-price',
  bestselling: '-best_seller,-created',
};

export function buildProductFilter(query: ProductQuery): string {
  const clauses = ['published = true'];
  if (query.category) clauses.push(`category = "${escapeFilter(query.category)}"`);
  if (query.search?.trim()) {
    const term = escapeFilter(query.search.trim());
    clauses.push(
      `(name ~ "${term}" || short_description ~ "${term}" || description ~ "${term}" || tags ~ "${term}")`,
    );
  }
  if (query.colors?.length) {
    const colorClauses = query.colors.map((color) => `colors ~ "${escapeFilter(color)}"`);
    clauses.push(`(${colorClauses.join(' || ')})`);
  }
  if (typeof query.minPrice === 'number') clauses.push(`price >= ${Math.round(query.minPrice)}`);
  if (typeof query.maxPrice === 'number') clauses.push(`price <= ${Math.round(query.maxPrice)}`);
  if (query.inStockOnly) clauses.push('stock > 0');
  if (query.featured) clauses.push('featured = true');
  if (query.bestSeller) clauses.push('best_seller = true');
  return clauses.join(' && ');
}

export const productService = {
  async list(query: ProductQuery): Promise<Paginated<Product>> {
    const response = await http.get('/collections/products/records', {
      params: {
        page: query.page ?? 1,
        perPage: query.perPage ?? 12,
        filter: buildProductFilter(query),
        sort: SORTS[query.sort ?? 'featured'],
        expand: 'category',
        skipTotal: false,
      },
    });
    return toPaginated<Product>(response.data);
  },

  async getBySlug(slug: string): Promise<Product | null> {
    const response = await http.get('/collections/products/records', {
      params: {
        perPage: 1,
        // Visibility is enforced by the collection rule (published || admin);
        // non-superusers may not filter by @request.* (PocketBase returns 403).
        filter: `slug = "${escapeFilter(slug)}"`,
        expand: 'category',
      },
    });
    return (response.data.items?.[0] as Product) ?? null;
  },

  async getById(id: string): Promise<Product | null> {
    try {
      const response = await http.get(`/collections/products/records/${id}`, {
        params: { expand: 'category' },
      });
      return response.data as Product;
    } catch {
      return null;
    }
  },

  async variants(productId: string): Promise<ProductVariant[]> {
    const response = await http.get('/collections/product_variants/records', {
      params: {
        perPage: 100,
        filter: `product = "${escapeFilter(productId)}" && active = true`,
        sort: 'color,size',
      },
    });
    return response.data.items as ProductVariant[];
  },

  async related(productId: string, categoryId: string, limit = 4): Promise<Product[]> {
    const response = await http.get('/collections/products/records', {
      params: {
        perPage: limit,
        filter: `published = true && category = "${escapeFilter(categoryId)}" && id != "${escapeFilter(productId)}"`,
        sort: '-featured,-created',
        expand: 'category',
      },
    });
    return response.data.items as Product[];
  },

  async listBySlugs(slugs: string[]): Promise<Product[]> {
    if (!slugs.length) return [];
    const clause = slugs.map((slug) => `slug = "${escapeFilter(slug)}"`).join(' || ');
    const response = await http.get('/collections/products/records', {
      params: { perPage: slugs.length, filter: `published = true && (${clause})` },
    });
    return response.data.items as Product[];
  },

  async facets(): Promise<ProductFacets> {
    const [productsResponse, categoriesResponse] = await Promise.all([
      http.get('/collections/products/records', {
        params: {
          perPage: 200,
          fields: 'id,colors,price,discount_price,category',
          filter: 'published = true',
          skipTotal: true,
        },
      }),
      http.get('/collections/categories/records', {
        params: { perPage: 100, sort: 'sort_order' },
      }),
    ]);

    const products = productsResponse.data.items as Pick<
      Product,
      'id' | 'colors' | 'price' | 'discount_price' | 'category'
    >[];
    const counts = new Map<string, number>();
    let min = Number.POSITIVE_INFINITY;
    let max = 0;

    for (const product of products) {
      for (const color of product.colors ?? []) {
        counts.set(color, (counts.get(color) ?? 0) + 1);
      }
      const effective =
        product.discount_price > 0 && product.discount_price < product.price
          ? product.discount_price
          : product.price;
      min = Math.min(min, effective);
      max = Math.max(max, effective);
    }

    return {
      colors: [...counts.entries()]
        .map(([value, count]) => ({ value, count }))
        .sort((a, b) => a.value.localeCompare(b.value)),
      priceRange: {
        min: Number.isFinite(min) ? min : 0,
        max,
      },
      categories: categoriesResponse.data.items,
    };
  },
};
