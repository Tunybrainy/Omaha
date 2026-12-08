import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '@/stores/auth';
import { PageLoader } from '@/components/ui/Spinner';

export function RequireAuth({ children }: { children: ReactNode }) {
  const user = useAuthStore((state) => state.user);
  const ready = useAuthStore((state) => state.ready);
  const location = useLocation();

  if (!ready) return <PageLoader label="Checking your session" />;
  if (!user) {
    return <Navigate to={`/login?redirect=${encodeURIComponent(location.pathname + location.search)}`} replace />;
  }
  return children;
}

export function RequireAdmin({ children }: { children: ReactNode }) {
  const user = useAuthStore((state) => state.adminUser);
  const ready = useAuthStore((state) => state.ready);

  if (!ready) return <PageLoader label="Checking your session" />;
  if (!user) return <Navigate to="/login?redirect=/admin" replace />;
  if (user.role !== 'admin') {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center px-6 text-center">
        <p className="eyebrow mb-3">403</p>
        <h1 className="text-h1">Not authorised</h1>
        <p className="mt-3 max-w-sm text-sm text-muted">
          This area is reserved for store administrators. If you believe this is a mistake, contact the
          store owner.
        </p>
        <a href="/" className="mt-6 text-[11px] uppercase tracking-[0.16em] underline underline-offset-4">
          Return to the storefront
        </a>
      </div>
    );
  }
  return children;
}
