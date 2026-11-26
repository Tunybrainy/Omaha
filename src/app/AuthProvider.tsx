import { useEffect, type ReactNode } from 'react';
import { pb } from '@/lib/pocketbase';
import { useAuthStore } from '@/stores/auth';
import type { AdminUser } from '@/types/models';

export function AuthProvider({ children }: { children: ReactNode }) {
  const setUser = useAuthStore((state) => state.setUser);
  const setReady = useAuthStore((state) => state.setReady);

  useEffect(() => {
    const sync = () => {
      setUser((pb.authStore.record as unknown as AdminUser | null) ?? null);
    };
    sync();
    setReady(true);
    return pb.authStore.onChange(sync);
  }, [setUser, setReady]);

  return children;
}
