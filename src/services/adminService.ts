import { http } from '@/lib/http';
import { escapeFilter, toPaginated } from './mappers';
import type {
  AdminOrderUpdate,
  AdminProductInput,
  AdminStats,
  InventoryAdjustment,
  Paginated,
} from '@/types/api';
import type {
  Category,
  Coupon,
  Customer,
  InventoryLog,
  Order,
  OrderItem,
  OrderStatus,
  Product,
  ProductVariant,
  Review,
  StoreSettings,
} from '@/types/models';

export interface AdminListQuery {
  page?: number;
  perPage?: number;
  search?: string;
  status?: string;
}

function buildProductForm(input: AdminProductInput, isCreate: boolean): FormData {
  const form = new FormData();
  const append = (key: string, value: string) => form.append(key, value);
  append('name', input.name);
  append('slug', input.slug);
  append('short_description', input.short_description);
  append('description', input.description);
  append('category', input.category);
  append('price', String(input.price));
  append('discount_price', String(input.discount_price));
  append('sku', input.sku);
  append('tags', JSON.stringify(input.tags));
  append('colors', JSON.stringify(input.colors));
  append('sizes', JSON.stringify(input.sizes));
  append('specifications', JSON.stringify(input.specifications));
  append('featured', String(input.featured));
  append('best_seller', String(input.best_seller));
  append('published', String(input.published));
  append('stock', String(input.stock));
  append('seo_title', input.seo_title);
  append('seo_description', input.seo_description);
  if (isCreate) form.append('stock', String(input.stock));
  for (const file of input.images ?? []) {
    form.append('images', file, file.name);
  }
  return form;
}

export const adminService = {
  async stats(): Promise<AdminStats> {
    const response = await http.get('/omaha/admin/stats');
    return response.data as AdminStats;
  },

  async listProducts(query: AdminListQuery = {}): Promise<Paginated<Product>> {
    const clauses: string[] = [];
    if (query.search?.trim()) {
      const term = escapeFilter(query.search.trim());
      clauses.push(`(name ~ "${term}" || sku ~ "${term}" || slug ~ "${term}")`);
    }
    if (query.status === 'published') clauses.push('published = true');
    if (query.status === 'draft') clauses.push('published = false');
    const response = await http.get('/collections/products/records', {
      params: {
        page: query.page ?? 1,
        perPage: query.perPage ?? 20,
        sort: '-created',
        filter: clauses.join(' && ') || undefined,
        expand: 'category',
      },
    });
    return toPaginated<Product>(response.data);
  },

  async getProduct(id: string): Promise<Product | null> {
    try {
      const response = await http.get(`/collections/products/records/${id}`, {
        params: { expand: 'category' },
      });
      return response.data as Product;
    } catch {
      return null;
    }
  },

  async createProduct(input: AdminProductInput): Promise<Product> {
    const response = await http.post('/collections/products/records', buildProductForm(input, true));
    return response.data as Product;
  },

  async updateProduct(id: string, input: AdminProductInput): Promise<Product> {
    const response = await http.patch(`/collections/products/records/${id}`, buildProductForm(input, false));
    return response.data as Product;
  },

  async deleteProduct(id: string): Promise<void> {
    await http.delete(`/collections/products/records/${id}`);
  },

  async variants(productId: string): Promise<ProductVariant[]> {
    const response = await http.get('/collections/product_variants/records', {
      params: { perPage: 100, filter: `product = "${escapeFilter(productId)}"`, sort: 'color,size' },
    });
    return response.data.items as ProductVariant[];
  },

  async createVariant(input: Omit<ProductVariant, 'id' | 'created' | 'updated'>): Promise<ProductVariant> {
    const response = await http.post('/collections/product_variants/records', input);
    return response.data as ProductVariant;
  },

  async updateVariant(id: string, input: Partial<ProductVariant>): Promise<ProductVariant> {
    const response = await http.patch(`/collections/product_variants/records/${id}`, input);
    return response.data as ProductVariant;
  },

  async deleteVariant(id: string): Promise<void> {
    await http.delete(`/collections/product_variants/records/${id}`);
  },

  async listCategories(): Promise<Category[]> {
    const response = await http.get('/collections/categories/records', {
      params: { perPage: 100, sort: 'sort_order' },
    });
    return response.data.items as Category[];
  },

  async createCategory(input: FormData): Promise<Category> {
    const response = await http.post('/collections/categories/records', input);
    return response.data as Category;
  },

  async updateCategory(id: string, input: FormData): Promise<Category> {
    const response = await http.patch(`/collections/categories/records/${id}`, input);
    return response.data as Category;
  },

  async deleteCategory(id: string): Promise<void> {
    await http.delete(`/collections/categories/records/${id}`);
  },

  async listOrders(
    query: AdminListQuery & { paymentStatus?: string },
  ): Promise<Paginated<Order>> {
    const clauses: string[] = [];
    if (query.search?.trim()) {
      const term = escapeFilter(query.search.trim());
      clauses.push(
        `(order_number ~ "${term}" || customer_name ~ "${term}" || customer_email ~ "${term}")`,
      );
    }
    if (query.status && query.status !== 'all') clauses.push(`status = "${escapeFilter(query.status)}"`);
    if (query.paymentStatus && query.paymentStatus !== 'all')
      clauses.push(`payment_status = "${escapeFilter(query.paymentStatus)}"`);
    const response = await http.get('/collections/orders/records', {
      params: {
        page: query.page ?? 1,
        perPage: query.perPage ?? 20,
        sort: '-created',
        filter: clauses.join(' && ') || undefined,
      },
    });
    return toPaginated<Order>(response.data);
  },

  async getOrder(id: string): Promise<{ order: Order; items: OrderItem[] } | null> {
    try {
      const order = await http.get(`/collections/orders/records/${id}`);
      const items = await http.get('/collections/order_items/records', {
        params: { perPage: 100, filter: `order = "${escapeFilter(id)}"` },
      });
      return { order: order.data as Order, items: items.data.items as OrderItem[] };
    } catch {
      return null;
    }
  },

  async updateOrderStatus(id: string, input: AdminOrderUpdate): Promise<Order> {
    const response = await http.post(`/omaha/admin/orders/${id}/status`, input);
    return response.data as Order;
  },

  async refundOrder(id: string): Promise<Order> {
    const response = await http.post(`/omaha/admin/orders/${id}/refund`, {});
    return response.data as Order;
  },

  async listCustomers(query: AdminListQuery = {}): Promise<Paginated<Customer>> {
    const clauses = ['role != "admin"'];
    if (query.search?.trim()) {
      const term = escapeFilter(query.search.trim());
      clauses.push(`(name ~ "${term}" || email ~ "${term}" || phone ~ "${term}")`);
    }
    const response = await http.get('/collections/users/records', {
      params: {
        page: query.page ?? 1,
        perPage: query.perPage ?? 20,
        sort: '-created',
        filter: clauses.join(' && '),
      },
    });
    return toPaginated<Customer>(response.data);
  },

  async customerOrders(userId: string): Promise<Order[]> {
    const response = await http.get('/collections/orders/records', {
      params: {
        perPage: 100,
        sort: '-created',
        filter: `user = "${escapeFilter(userId)}"`,
      },
    });
    return response.data.items as Order[];
  },

  async inventoryLogs(): Promise<InventoryLog[]> {
    const response = await http.get('/collections/inventory_logs/records', {
      params: { perPage: 100, sort: '-created', expand: 'product,variant,admin' },
    });
    return response.data.items as InventoryLog[];
  },

  async adjustInventory(input: InventoryAdjustment): Promise<void> {
    await http.post('/omaha/admin/inventory/adjust', input);
  },

  async listCoupons(): Promise<Coupon[]> {
    const response = await http.get('/collections/coupons/records', {
      params: { perPage: 100, sort: '-created' },
    });
    return response.data.items as Coupon[];
  },

  async createCoupon(input: Partial<Coupon>): Promise<Coupon> {
    const response = await http.post('/collections/coupons/records', input);
    return response.data as Coupon;
  },

  async updateCoupon(id: string, input: Partial<Coupon>): Promise<Coupon> {
    const response = await http.patch(`/collections/coupons/records/${id}`, input);
    return response.data as Coupon;
  },

  async deleteCoupon(id: string): Promise<void> {
    await http.delete(`/collections/coupons/records/${id}`);
  },

  async listReviews(status = 'all'): Promise<Review[]> {
    const response = await http.get('/collections/reviews/records', {
      params: {
        perPage: 100,
        sort: '-created',
        filter: status === 'all' ? undefined : `status = "${escapeFilter(status)}"`,
        expand: 'product,user',
      },
    });
    return response.data.items as Review[];
  },

  async moderateReview(id: string, status: Review['status']): Promise<Review> {
    const response = await http.patch(`/collections/reviews/records/${id}`, { status });
    return response.data as Review;
  },

  async getSettings(): Promise<StoreSettings | null> {
    const response = await http.get('/collections/store_settings/records', { params: { perPage: 1 } });
    return (response.data.items?.[0] as StoreSettings) ?? null;
  },

  async updateSettings(id: string, input: Partial<StoreSettings>): Promise<StoreSettings> {
    const response = await http.patch(`/collections/store_settings/records/${id}`, input);
    return response.data as StoreSettings;
  },

  async setOrderStatus(id: string, status: OrderStatus): Promise<Order> {
    return adminService.updateOrderStatus(id, { status });
  },
};
