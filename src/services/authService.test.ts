import { beforeEach, describe, expect, it, vi } from 'vitest';

const authWithPassword = vi.fn();
const authWithOAuth2 = vi.fn();
const create = vi.fn();
const clear = vi.fn();
const saveCustomer = vi.fn();
const saveAdmin = vi.fn();
const clearAdmin = vi.fn();
const clearAuthClient = vi.fn();

vi.mock('@/lib/pocketbase', () => ({
  pb: {
    authStore: { token: '', record: null, isValid: false, clear, save: saveCustomer },
    collection: () => ({ authWithPassword, authWithOAuth2, create }),
  },
  adminPb: {
    authStore: { token: '', record: null, isValid: false, clear: clearAdmin, save: saveAdmin },
  },
  authClient: {
    authStore: { clear: clearAuthClient },
    collection: () => ({ authWithPassword, authWithOAuth2, create }),
  },
}));

const { authService } = await import('./authService');

describe('authService', () => {
  beforeEach(() => {
    authWithPassword.mockReset();
    authWithOAuth2.mockReset();
    create.mockReset();
    clear.mockReset();
    saveCustomer.mockReset();
    saveAdmin.mockReset();
    clearAdmin.mockReset();
    clearAuthClient.mockReset();
  });

  it('signs in with email and password into the customer session', async () => {
    authWithPassword.mockResolvedValue({
      token: 'customer-token',
      record: { id: 'u1', email: 'ada@example.com', role: 'customer' },
    });
    const user = await authService.login('ada@example.com', 'secret123');
    expect(authWithPassword).toHaveBeenCalledWith('ada@example.com', 'secret123');
    expect(user.id).toBe('u1');
    expect(saveCustomer).toHaveBeenCalledWith('customer-token', user);
    expect(saveAdmin).not.toHaveBeenCalled();
  });

  it('keeps an admin login in its own session slot', async () => {
    authWithPassword.mockResolvedValue({
      token: 'admin-token',
      record: { id: 'a1', email: 'admin@omaha.test', role: 'admin' },
    });
    const user = await authService.login('admin@omaha.test', 'secret123');
    expect(saveAdmin).toHaveBeenCalledWith('admin-token', user);
    expect(saveCustomer).not.toHaveBeenCalled();
  });

  it('signs in with Google into the customer session', async () => {
    authWithOAuth2.mockResolvedValue({
      token: 'google-token',
      record: { id: 'g1', email: 'google@example.com', role: 'customer' },
    });
    const user = await authService.loginWithGoogle();
    expect(authWithOAuth2).toHaveBeenCalledWith({ provider: 'google' });
    expect(user.id).toBe('g1');
    expect(saveCustomer).toHaveBeenCalledWith('google-token', user);
    expect(saveAdmin).not.toHaveBeenCalled();
  });

  it('registers then signs the customer in', async () => {
    create.mockResolvedValue({ id: 'u2' });
    authWithPassword.mockResolvedValue({
      token: 'new-token',
      record: { id: 'u2', email: 'new@example.com', role: 'customer' },
    });
    const user = await authService.register({
      name: 'New Customer',
      email: 'new@example.com',
      phone: '+2348000000000',
      password: 'password123',
    });
    expect(create).toHaveBeenCalled();
    expect(authWithPassword).toHaveBeenCalledWith('new@example.com', 'password123');
    expect(user.id).toBe('u2');
  });

  it('clears the PocketBase auth store on logout', () => {
    authService.logout();
    expect(clear).toHaveBeenCalled();
  });
});
