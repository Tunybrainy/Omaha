import { pb } from '@/lib/pocketbase';
import type { AdminUser } from '@/types/models';

export interface RegisterInput {
  name: string;
  email: string;
  phone: string;
  password: string;
}

export const authService = {
  async login(email: string, password: string): Promise<AdminUser> {
    const auth = await pb.collection('users').authWithPassword(email, password);
    return auth.record as unknown as AdminUser;
  },

  async register(input: RegisterInput): Promise<AdminUser> {
    await pb.collection('users').create({
      email: input.email,
      password: input.password,
      passwordConfirm: input.password,
      name: input.name,
      phone: input.phone,
    });
    const auth = await pb.collection('users').authWithPassword(input.email, input.password);
    return auth.record as unknown as AdminUser;
  },

  logout(): void {
    pb.authStore.clear();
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
