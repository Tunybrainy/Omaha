export interface BaseRecord {
  id: string;
  created: string;
  updated: string;
  collectionId?: string;
  collectionName?: string;
}

export type PaymentProvider = 'monnify' | 'paystack' | 'manual';
export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'refunded';
export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'processing'
  | 'shipped'
  | 'delivered'
  | 'cancelled'
  | 'refunded';

export interface Category extends BaseRecord {
  name: string;
  slug: string;
  description: string;
  image: string;
  featured: boolean;
  sort_order: number;
  product_count?: number;
}

export interface ProductSpecification {
  label: string;
  value: string;
}

export interface Product extends BaseRecord {
  name: string;
  slug: string;
  short_description: string;
  description: string;
  category: string;
  price: number;
  discount_price: number;
  sku: string;
  images: string[];
  tags: string[];
  colors: string[];
  sizes: string[];
  specifications: ProductSpecification[];
  featured: boolean;
  best_seller: boolean;
  published: boolean;
  stock: number;
  seo_title: string;
  seo_description: string;
  rating_average?: number;
  rating_count?: number;
  expand?: {
    category?: Category;
    variants?: ProductVariant[];
  };
}

export interface ProductVariant extends BaseRecord {
  product: string;
  color: string;
  size: string;
  sku: string;
  price_override: number;
  stock: number;
  active: boolean;
}

export interface CartItem {
  productId: string;
  variantId: string | null;
  quantity: number;
  /** Snapshot for display only; the backend recalculates at checkout. */
  snapshot: {
    name: string;
    slug: string;
    image: string;
    unitPrice: number;
    maxQuantity: number;
    variantLabel: string;
  };
}

export interface Address extends BaseRecord {
  user: string;
  recipient_name: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  country: string;
  postal_code: string;
  instructions: string;
  is_default: boolean;
}

export interface OrderItem extends BaseRecord {
  order: string;
  product: string;
  product_name: string;
  product_image: string;
  sku: string;
  variant_label: string;
  unit_price: number;
  quantity: number;
  total: number;
}

export interface Order extends BaseRecord {
  order_number: string;
  user: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  shipping_address: AddressSnapshot;
  subtotal: number;
  shipping_fee: number;
  discount: number;
  tax: number;
  total: number;
  coupon_code: string;
  payment_provider: PaymentProvider;
  payment_reference: string;
  payment_status: PaymentStatus;
  status: OrderStatus;
  tracking_number: string;
  notes: string;
  paid_at: string;
  items?: OrderItem[];
}

export interface AddressSnapshot {
  recipient_name: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  country: string;
  postal_code: string;
  instructions: string;
}

export interface Payment extends BaseRecord {
  order: string;
  provider: PaymentProvider;
  reference: string;
  amount: number;
  status: PaymentStatus;
  verification: Record<string, unknown>;
  transaction_date: string;
}

export interface Review extends BaseRecord {
  user: string;
  product: string;
  rating: number;
  title: string;
  content: string;
  status: 'pending' | 'approved' | 'rejected';
  verified_purchase: boolean;
  author_name?: string;
  expand?: { product?: Product; user?: AdminUser };
}

export interface Coupon extends BaseRecord {
  code: string;
  type: 'percent' | 'fixed';
  value: number;
  expires_at: string;
  min_purchase: number;
  max_discount: number;
  usage_limit: number;
  used_count: number;
  active: boolean;
}

export interface InventoryLog extends BaseRecord {
  product: string;
  variant: string;
  adjustment: number;
  reason: string;
  admin: string;
  expand?: { product?: Product; variant?: ProductVariant; admin?: AdminUser };
}

export interface StoreSettings extends BaseRecord {
  announcement: string;
  shipping_fee: number;
  free_shipping_threshold: number;
  tax_rate: number;
  low_stock_threshold: number;
  monnify_enabled: boolean;
  support_email: string;
  updated_by: string;
}

export interface WishlistItem extends BaseRecord {
  user: string;
  product: string;
  expand?: { product?: Product };
}

export interface AdminUser extends BaseRecord {
  email: string;
  name: string;
  phone: string;
  avatar: string;
  role: 'customer' | 'admin';
  verified: boolean;
  lastLogin?: string;
}

export interface Customer extends AdminUser {
  order_count?: number;
  total_spent?: number;
}
