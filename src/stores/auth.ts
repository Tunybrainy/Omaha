import type { RecordModel } from 'pocketbase';
import { create } from 'zustand';
import { adminPb, pb } from '@/lib/pocketbase';
import type { AdminUser } from '@/types/models';

interface AuthState {
  /** Storefront/customer session. */
  user: AdminUser | null;
  /** Admin dashboard session, stored separately from the customer session. */
  adminUser: AdminUser | null;
  ready: boolean;
  setUser: (user: AdminUser | null) => void;
  setAdminUser: (user: AdminUser | null) => void;
  setReady: (ready: boolean) => void;
  isAdmin: () => boolean;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  adminUser: null,
  ready: true,
  setUser: (user) => set({ user }),
  setAdminUser: (adminUser) => set({ adminUser }),
  setReady: (ready) => set({ ready }),
  isAdmin: () => (get().adminUser ?? get().user)?.role === 'admin',
}));

function asUser(record: unknown): AdminUser | null {
  return (record as AdminUser | null) ?? null;
}

// An admin session saved before the split lives in the customer slot; move it
// across so the dashboard keeps working and the storefront stays a customer.
const legacy = asUser(pb.authStore.record);
const legacyRecord = pb.authStore.record;
if (legacy?.role === 'admin' && legacyRecord && !adminPb.authStore.record && pb.authStore.isValid) {
  adminPb.authStore.save(pb.authStore.token, legacyRecord as RecordModel);
  pb.authStore.clear();
}

useAuthStore.setState({
  user: asUser(pb.authStore.record),
  adminUser: asUser(adminPb.authStore.record),
  ready: true,
});

pb.authStore.onChange(() => {
  useAuthStore.setState({ user: asUser(pb.authStore.record) });
});

adminPb.authStore.onChange(() => {
  useAuthStore.setState({ adminUser: asUser(adminPb.authStore.record) });
});

export function displayName(user: AdminUser | null): string {
  if (!user) return 'Guest';
  return user.name?.trim() || user.email;
}
