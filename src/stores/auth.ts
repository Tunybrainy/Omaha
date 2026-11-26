import { create } from 'zustand';
import type { AdminUser } from '@/types/models';

interface AuthState {
  user: AdminUser | null;
  ready: boolean;
  setUser: (user: AdminUser | null) => void;
  setReady: (ready: boolean) => void;
  isAdmin: () => boolean;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  ready: false,
  setUser: (user) => set({ user }),
  setReady: (ready) => set({ ready }),
  isAdmin: () => get().user?.role === 'admin',
}));

export function displayName(user: AdminUser | null): string {
  if (!user) return 'Guest';
  return user.name?.trim() || user.email;
}
