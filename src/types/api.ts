import type {
  AdminUser,
  AddressSnapshot,
  CartItem,
  Category,
  Coupon,
  Customer,
  InventoryLog,
  Order,
  OrderItem,
  OrderStatus,
  PaymentStatus,
  Product,
  Review,
  StoreSettings,
} from './models';

export interface Paginated<T> {
  page: number;
  perPage: number;
  totalItems: number;
  totalPages: number;
  items: T[];
}

export interface ProductQuery {
  page?: number;
  perPage?: number;
  search?: string;
  category?: string;
  colors?: string[];
  minPrice?: number;
  maxPrice?: number;
  inStockOnly?: boolean;
  featured?: boolean;
  bestSeller?: boolean;
  sort?: ProductSort;
}

export type ProductSort = 'featured' | 'newest' | 'price-asc' | 'price-desc' | 'bestselling';

export interface ProductFacets {
  colors: { value: string; count: number }[];
  priceRange: { min: number; max: number };
  categories: Category[];
}

export interface CartLineInput {
  productId: string;
  variantId: string | null;
  quantity: number;
}

export interface CheckoutCustomer {
  name: string;
  email: string;
  phone: string;
}

export interface CheckoutPayload {
  items: CartLineInput[];
  customer: CheckoutCustomer;
  address: AddressSnapshot;
  couponCode?: string;
  notes?: string;
}

export interface CheckoutPricing {
  subtotal: number;
  shippingFee: number;
  discount: number;
  tax: number;
  total: number;
  freeShippingThreshold: number;
  shippingFeeStandard: number;
}

export interface CheckoutQuote {
  items: {
    productId: string;
    variantId: string | null;
    name: string;
    image: string;
    variantLabel: string;
    unitPrice: number;
    quantity: number;
    lineTotal: number;
    maxQuantity: number;
  }[];
  pricing: CheckoutPricing;
  coupon: { code: string; description: string } | null;
}

export interface CheckoutPayment {
  provider: 'paystack';
  reference: string;
  authorizationUrl: string;
  accessCode: string;
  mock: boolean;
}

export interface CheckoutResult {
  order: Order;
  items: OrderItem[];
  payment: CheckoutPayment | null;
  paymentError?: string;
}

export interface VerifyPaymentResult {
  order: Order;
  alreadyPaid: boolean;
  status: PaymentStatus;
}

export interface AdminStats {
  totals: {
    revenue: number;
    orders: number;
    customers: number;
    products: number;
    pendingOrders: number;
    paidOrders: number;
  };
  salesByDay: { date: string; revenue: number; orders: number }[];
  recentOrders: Order[];
  topProducts: { productId: string; name: string; units: number; revenue: number }[];
  lowStock: { id: string; name: string; stock: number; type: 'product' | 'variant'; variantLabel?: string }[];
  statusBreakdown: { status: OrderStatus; count: number }[];
}

export interface AdminProductInput {
  name: string;
  slug: string;
  short_description: string;
  description: string;
  category: string;
  price: number;
  discount_price: number;
  sku: string;
  tags: string[];
  colors: string[];
  sizes: string[];
  specifications: { label: string; value: string }[];
  featured: boolean;
  best_seller: boolean;
  published: boolean;
  stock: number;
  seo_title: string;
  seo_description: string;
  images?: File[];
  retainedImages?: string[];
}

export interface AdminOrderUpdate {
  status?: OrderStatus;
  tracking_number?: string;
  notes?: string;
}

export interface InventoryAdjustment {
  productId: string;
  variantId?: string | null;
  adjustment: number;
  reason: string;
}

export interface NewsletterInput {
  email: string;
}

export interface ContactMessage {
  name: string;
  email: string;
  subject: string;
  message: string;
}

export interface AdminData {
  products: Product[];
  categories: Category[];
  orders: Order[];
  customers: Customer[];
  coupons: Coupon[];
  reviews: Review[];
  logs: InventoryLog[];
  settings: StoreSettings;
  admin: AdminUser;
}

export interface PaginatedOrders {
  items: Order[];
  totalItems: number;
  page: number;
  totalPages: number;
}

export type CartSnapshot = CartItem[];
