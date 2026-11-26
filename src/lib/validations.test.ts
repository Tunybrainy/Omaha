import { describe, expect, it } from 'vitest';
import {
  checkoutSchema,
  inventorySchema,
  loginSchema,
  registerSchema,
  reviewSchema,
} from './validations';

const validCheckout = {
  name: 'Ada Okonkwo',
  email: 'ada@example.com',
  phone: '+2348021110001',
  address: '7B Bourdillon Road',
  city: 'Lagos',
  state: 'Lagos',
  country: 'Nigeria',
  postal_code: '',
  instructions: '',
  notes: '',
  couponCode: '',
};

describe('checkout validation', () => {
  it('accepts a complete checkout', () => {
    expect(checkoutSchema.safeParse(validCheckout).success).toBe(true);
  });

  it('rejects a missing name', () => {
    const result = checkoutSchema.safeParse({ ...validCheckout, name: '' });
    expect(result.success).toBe(false);
  });

  it('rejects an invalid email', () => {
    const result = checkoutSchema.safeParse({ ...validCheckout, email: 'not-an-email' });
    expect(result.success).toBe(false);
  });

  it('rejects a short phone number', () => {
    const result = checkoutSchema.safeParse({ ...validCheckout, phone: '123' });
    expect(result.success).toBe(false);
  });

  it('rejects a missing state', () => {
    const result = checkoutSchema.safeParse({ ...validCheckout, state: '' });
    expect(result.success).toBe(false);
  });
});

describe('auth validation', () => {
  it('accepts valid login credentials', () => {
    expect(loginSchema.safeParse({ email: 'a@b.co', password: 'secret' }).success).toBe(true);
  });

  it('requires matching passwords on registration', () => {
    const result = registerSchema.safeParse({
      name: 'Ada',
      email: 'ada@example.com',
      phone: '+2348021110001',
      password: 'password123',
      confirmPassword: 'different',
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.some((issue) => issue.path[0] === 'confirmPassword')).toBe(true);
    }
  });

  it('requires an eight character password', () => {
    const result = registerSchema.safeParse({
      name: 'Ada',
      email: 'ada@example.com',
      phone: '+2348021110001',
      password: 'short',
      confirmPassword: 'short',
    });
    expect(result.success).toBe(false);
  });
});

describe('review and inventory validation', () => {
  it('requires review content', () => {
    expect(reviewSchema.safeParse({ rating: 5, title: '', content: 'short' }).success).toBe(false);
    expect(reviewSchema.safeParse({ rating: 5, title: '', content: 'Beautifully made bag.' }).success).toBe(true);
  });

  it('rejects a zero inventory adjustment', () => {
    expect(inventorySchema.safeParse({ adjustment: 0, reason: 'Stocktake' }).success).toBe(false);
    expect(inventorySchema.safeParse({ adjustment: -2, reason: 'Damaged' }).success).toBe(true);
  });
});
