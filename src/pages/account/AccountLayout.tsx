import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { LayoutDashboard, MapPin, Package, UserRound, Heart, LogOut, ShieldCheck } from 'lucide-react';
import { useAuthStore, displayName } from '@/stores/auth';
import { authService } from '@/services/authService';
import { cn } from '@/lib/utils';

const links = [
  { to: '/account', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/account/orders', label: 'Orders', icon: Package },
  { to: '/account/addresses', label: 'Addresses', icon: MapPin },
  { to: '/account/profile', label: 'Profile', icon: UserRound },
  { to: '/wishlist', label: 'Wishlist', icon: Heart },
];

export default function AccountLayout() {
  const user = useAuthStore((state) => state.user);
  const setUser = useAuthStore((state) => state.setUser);
  const navigate = useNavigate();

  const signOut = () => {
    authService.logout();
    setUser(null);
    navigate('/');
  };

  return (
    <div className="container-page py-10 lg:py-14">
      <header className="border-b border-line pb-7">
        <p className="eyebrow mb-3">Your account</p>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h1 className="text-h1">{displayName(user)}</h1>
          <p className="text-sm text-muted">{user?.email}</p>
        </div>
      </header>

      <div className="mt-8 grid gap-10 lg:grid-cols-[220px_1fr] lg:gap-16">
        <aside>
          <nav aria-label="Account" className="flex flex-wrap gap-x-5 gap-y-1 border-b border-line pb-4 lg:flex-col lg:gap-0 lg:border-0 lg:pb-0">
            {links.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-2.5 border-b border-line py-3 text-[12px] uppercase tracking-[0.1em] transition-colors last:border-0',
                    isActive ? 'text-ink' : 'text-muted hover:text-ink',
                  )
                }
              >
                <link.icon className="size-4" strokeWidth={1.4} />
                {link.label}
              </NavLink>
            ))}
            {user?.role === 'admin' ? (
              <NavLink
                to="/admin"
                className="flex items-center gap-2.5 border-b border-line py-3 text-[12px] uppercase tracking-[0.1em] text-muted hover:text-ink"
              >
                <ShieldCheck className="size-4" strokeWidth={1.4} />
                Admin dashboard
              </NavLink>
            ) : null}
            <button
              type="button"
              onClick={signOut}
              className="flex items-center gap-2.5 py-3 text-left text-[12px] uppercase tracking-[0.1em] text-muted hover:text-ink"
            >
              <LogOut className="size-4" strokeWidth={1.4} />
              Sign out
            </button>
          </nav>
        </aside>

        <div className="min-w-0">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
