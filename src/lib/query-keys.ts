import type { ProductQuery } from '@/types/api';

export const queryKeys = {
  products: {
    all: ['products'] as const,
    list: (query: ProductQuery) => ['products', 'list', query] as const,
    detail: (slug: string) => ['products', 'detail', slug] as const,
    variants: (productId: string) => ['products', 'variants', productId] as const,
    related: (productId: string, categoryId: string) =>
      ['products', 'related', productId, categoryId] as const,
    facets: ['products', 'facets'] as const,
  },
  categories: ['categories'] as const,
  cartQuote: (signature: string) => ['cart', 'quote', signature] as const,
  order: (id: string) => ['orders', 'detail', id] as const,
  myOrders: ['orders', 'mine'] as const,
  orderLookup: (number: string, email: string) => ['orders', 'lookup', number, email] as const,
  addresses: ['addresses'] as const,
  wishlist: ['wishlist'] as const,
  reviews: (productId: string) => ['reviews', productId] as const,
  settings: ['settings'] as const,
  admin: {
    stats: ['admin', 'stats'] as const,
    products: (query: unknown) => ['admin', 'products', query] as const,
    product: (id: string) => ['admin', 'product', id] as const,
    categories: ['admin', 'categories'] as const,
    orders: (query: unknown) => ['admin', 'orders', query] as const,
    order: (id: string) => ['admin', 'order', id] as const,
    customers: (query: unknown) => ['admin', 'customers', query] as const,
    logs: ['admin', 'logs'] as const,
    coupons: ['admin', 'coupons'] as const,
    reviews: ['admin', 'reviews'] as const,
  },
};
