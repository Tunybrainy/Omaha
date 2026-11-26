import { beforeEach, describe, expect, it, vi } from 'vitest';

const authWithPassword = vi.fn();
const create = vi.fn();
const clear = vi.fn();

vi.mock('@/lib/pocketbase', () => ({
  pb: {
    authStore: { token: '', record: null, isValid: false, clear },
    collection: () => ({ authWithPassword, create }),
  },
}));

const { authService } = await import('./authService');

describe('authService', () => {
  beforeEach(() => {
    authWithPassword.mockReset();
    create.mockReset();
    clear.mockReset();
  });

  it('signs in with email and password', async () => {
    authWithPassword.mockResolvedValue({ record: { id: 'u1', email: 'ada@example.com' } });
    const user = await authService.login('ada@example.com', 'secret123');
    expect(authWithPassword).toHaveBeenCalledWith('ada@example.com', 'secret123');
    expect(user.id).toBe('u1');
  });

  it('registers then signs the customer in', async () => {
    create.mockResolvedValue({ id: 'u2' });
    authWithPassword.mockResolvedValue({ record: { id: 'u2', email: 'new@example.com' } });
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
