import { z } from 'zod';

const email = z.string().trim().min(1, 'Email is required').email('Enter a valid email address');
const phone = z
  .string()
  .trim()
  .min(7, 'Enter a valid phone number')
  .regex(/^[0-9+()\s-]{7,20}$/, 'Enter a valid phone number');

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Enter your password'),
});

export const registerSchema = z
  .object({
    name: z.string().trim().min(2, 'Enter your full name').max(120),
    email,
    phone,
    password: z.string().min(8, 'Use at least 8 characters'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const forgotPasswordSchema = z.object({ email });

export const resetPasswordSchema = z
  .object({
    password: z.string().min(8, 'Use at least 8 characters'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const profileSchema = z.object({
  name: z.string().trim().min(2, 'Enter your full name').max(120),
  phone: phone.or(z.literal('')),
});

export const passwordChangeSchema = z
  .object({
    currentPassword: z.string().min(1, 'Enter your current password'),
    password: z.string().min(8, 'Use at least 8 characters'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const customerInfoSchema = z.object({
  name: z.string().trim().min(2, 'Enter your full name').max(160),
  email,
  phone,
});

export const addressSchema = z.object({
  recipient_name: z.string().trim().min(2, 'Enter the recipient name').max(120),
  phone,
  address: z.string().trim().min(4, 'Enter a street address').max(400),
  city: z.string().trim().min(1, 'Enter a city').max(120),
  state: z.string().trim().min(1, 'Select a state'),
  country: z.string().trim().min(2, 'Enter a country').max(120),
  postal_code: z.string().trim().max(20),
  instructions: z.string().trim().max(400),
  is_default: z.boolean(),
});

export const checkoutSchema = z.object({
  name: z.string().trim().min(2, 'Enter your full name').max(160),
  email,
  phone,
  address: z.string().trim().min(4, 'Enter a street address').max(400),
  city: z.string().trim().min(1, 'Enter a city').max(120),
  state: z.string().trim().min(1, 'Select a state'),
  country: z.string().trim().min(2, 'Enter a country').max(120),
  postal_code: z.string().trim().max(20),
  instructions: z.string().trim().max(400),
  notes: z.string().trim().max(2000),
  couponCode: z.string().trim().max(64),
});

export const reviewSchema = z.object({
  rating: z.number().min(1, 'Choose a rating').max(5),
  title: z.string().trim().max(140),
  content: z.string().trim().min(10, 'Write at least 10 characters').max(2000),
});

export const newsletterSchema = z.object({ email });

export const adminProductSchema = z.object({
  name: z.string().trim().min(2, 'Enter a product name').max(160),
  slug: z
    .string()
    .trim()
    .min(2, 'Enter a slug')
    .max(160)
    .regex(/^[a-z0-9-]+$/, 'Use lowercase letters, numbers and dashes'),
  category: z.string().min(1, 'Choose a category'),
  short_description: z.string().trim().max(300),
  description: z.string().trim().max(8000),
  price: z.number().min(0, 'Price must be positive'),
  discount_price: z.number().min(0),
  sku: z.string().trim().max(64),
  stock: z.number().int().min(0),
  colors: z.string().trim(),
  sizes: z.string().trim(),
  tags: z.string().trim(),
  specifications: z
    .array(z.object({ label: z.string().trim().min(1), value: z.string().trim().min(1) }))
    .max(20),
  featured: z.boolean(),
  best_seller: z.boolean(),
  published: z.boolean(),
  seo_title: z.string().trim().max(160),
  seo_description: z.string().trim().max(320),
});

export const categorySchema = z.object({
  name: z.string().trim().min(2, 'Enter a name').max(120),
  slug: z
    .string()
    .trim()
    .min(2, 'Enter a slug')
    .max(120)
    .regex(/^[a-z0-9-]+$/, 'Use lowercase letters, numbers and dashes'),
  description: z.string().trim().max(600),
  featured: z.boolean(),
  sort_order: z.number().int().min(0),
});

export const variantSchema = z.object({
  color: z.string().trim().min(1, 'Add a colour').max(60),
  size: z.string().trim().max(60),
  sku: z.string().trim().max(64),
  stock: z.number().int().min(0),
  price_override: z.number().min(0),
  active: z.boolean(),
});

export const couponSchema = z.object({
  code: z
    .string()
    .trim()
    .min(3, 'Enter a code')
    .max(64)
    .regex(/^[A-Z0-9_-]+$/, 'Use capitals, numbers, dashes or underscores'),
  type: z.enum(['percent', 'fixed']),
  value: z.number().min(1, 'Enter a value'),
  min_purchase: z.number().min(0),
  max_discount: z.number().min(0),
  usage_limit: z.number().int().min(0),
  expires_at: z.string(),
  active: z.boolean(),
});

export const settingsSchema = z.object({
  announcement: z.string().trim().max(240),
  shipping_fee: z.number().min(0),
  free_shipping_threshold: z.number().min(0),
  tax_rate: z.number().min(0).max(1),
  low_stock_threshold: z.number().int().min(0),
  support_email: z.string().trim().email('Enter a valid email').or(z.literal('')),
  paystack_enabled: z.boolean(),
});

export const inventorySchema = z.object({
  adjustment: z.number().int().refine((value) => value !== 0, 'Adjustment cannot be zero'),
  reason: z.string().trim().min(3, 'Add a reason').max(300),
});

export const trackOrderSchema = z.object({ orderNumber: z.string().trim().min(3), email });
