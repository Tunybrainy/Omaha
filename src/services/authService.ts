import type { RecordModel } from 'pocketbase';
import { adminPb, authClient, pb } from '@/lib/pocketbase';
import type { AdminUser } from '@/types/models';

export interface RegisterInput {
  name: string;
  email: string;
  phone: string;
  password: string;
}

/**
 * Sign in without disturbing the other session: the account's role decides
 * which slot (customer or admin) keeps the token, so a customer tab and an
 * admin tab can both stay authenticated.
 */
function persistAuth(auth: { token: string; record: unknown }): AdminUser {
  const record = auth.record as AdminUser;
  const store = record.role === 'admin' ? adminPb.authStore : pb.authStore;
  store.save(auth.token, record as unknown as RecordModel);
  authClient.authStore.clear();
  return record;
}

async function authenticate(email: string, password: string): Promise<AdminUser> {
  const auth = await authClient.collection('users').authWithPassword(email, password);
  return persistAuth(auth);
}

export const authService = {
  async login(email: string, password: string): Promise<AdminUser> {
    return authenticate(email, password);
  },

  async loginWithGoogle(): Promise<AdminUser> {
    const auth = await authClient.collection('users').authWithOAuth2({ provider: 'google' });
    return persistAuth(auth);
  },

  async register(input: RegisterInput): Promise<AdminUser> {
    await authClient.collection('users').create({
      email: input.email,
      password: input.password,
      passwordConfirm: input.password,
      name: input.name,
      phone: input.phone,
    });
    return authenticate(input.email, input.password);
  },

  logout(scope: 'customer' | 'admin' = 'customer'): void {
    (scope === 'admin' ? adminPb.authStore : pb.authStore).clear();
  },

  async updateProfile(userId: string, input: { name?: string; phone?: string; avatar?: File }): Promise<AdminUser> {
    const record = await pb.collection('users').update(userId, input);
    if (pb.authStore.record?.id === userId) {
      pb.authStore.save(pb.authStore.token, record);
    }
    return record as unknown as AdminUser;
  },

  async changePassword(oldPassword: string, password: string): Promise<void> {
    await pb.collection('users').update(pb.authStore.record!.id, {
      oldPassword,
      password,
      passwordConfirm: password,
    });
  },

  async requestPasswordReset(email: string): Promise<void> {
    await pb.collection('users').requestPasswordReset(email);
  },

  async confirmPasswordReset(token: string, password: string): Promise<void> {
    await pb.collection('users').confirmPasswordReset(token, password, password);
  },

  async requestVerification(email: string): Promise<void> {
    await pb.collection('users').requestVerification(email);
  },

  async confirmVerification(token: string): Promise<void> {
    await pb.collection('users').confirmVerification(token);
  },
};
