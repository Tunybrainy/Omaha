import { NavLink, Outlet, Link, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Boxes,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  Package,
  Settings,
  ShieldCheck,
  ShoppingCart,
  Store,
  TicketPercent,
  Users,
} from 'lucide-react';
import { brand } from '@/config/brand';
import { useAuthStore } from '@/stores/auth';
import { authService } from '@/services/authService';
import { cn } from '@/lib/utils';

const links = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/orders', label: 'Orders', icon: ShoppingCart },
  { to: '/admin/products', label: 'Products', icon: Package },
  { to: '/admin/categories', label: 'Categories', icon: Boxes },
  { to: '/admin/inventory', label: 'Inventory', icon: BarChart3 },
  { to: '/admin/customers', label: 'Customers', icon: Users },
  { to: '/admin/reviews', label: 'Reviews', icon: MessageSquare },
  { to: '/admin/coupons', label: 'Coupons', icon: TicketPercent },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
];

export default function AdminLayout() {
  const user = useAuthStore((state) => state.adminUser);
  const setUser = useAuthStore((state) => state.setAdminUser);
  const navigate = useNavigate();

  const signOut = () => {
    authService.logout('admin');
    setUser(null);
    navigate('/login');
  };

  return (
    <div className="min-h-dvh bg-bone lg:grid lg:grid-cols-[240px_1fr]">
      <aside className="hidden border-r border-line bg-ink text-bone lg:flex lg:flex-col">
        <div className="border-b border-bone/10 px-6 py-6">
          <Link to="/" className="font-display text-2xl tracking-[0.2em]">
            {brand.logo.wordmark}
          </Link>
          <p className="mt-2 flex items-center gap-1.5 text-[10px] uppercase tracking-[0.16em] text-bone/50">
            <ShieldCheck className="size-3" /> Store admin
          </p>
        </div>
        <nav aria-label="Admin" className="flex-1 py-4">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 border-l-2 px-6 py-2.5 text-[11px] uppercase tracking-[0.12em] transition-colors',
                  isActive
                    ? 'border-bone bg-bone/10 text-bone'
                    : 'border-transparent text-bone/60 hover:bg-bone/5 hover:text-bone',
                )
              }
            >
              <link.icon className="size-4" strokeWidth={1.4} />
              {link.label}
            </NavLink>
          ))}
        </nav>
        <div className="border-t border-bone/10 p-4">
          <Link
            to="/"
            className="flex items-center gap-2 px-2 py-2 text-[11px] uppercase tracking-[0.12em] text-bone/60 hover:text-bone"
          >
            <Store className="size-4" strokeWidth={1.4} /> View storefront
          </Link>
          <button
            type="button"
            onClick={signOut}
            className="flex w-full items-center gap-2 px-2 py-2 text-left text-[11px] uppercase tracking-[0.12em] text-bone/60 hover:text-bone"
          >
            <LogOut className="size-4" strokeWidth={1.4} /> Sign out
          </button>
          <p className="mt-3 px-2 text-[10px] text-bone/40">{user?.email}</p>
        </div>
      </aside>

      <div className="min-w-0">
        <div className="sticky top-0 z-30 flex items-center gap-3 overflow-x-auto border-b border-line bg-bone px-4 py-3 lg:hidden">
          <Link to="/admin" className="font-display text-lg tracking-[0.16em]">
            {brand.logo.wordmark}
          </Link>
          <nav aria-label="Admin mobile" className="flex gap-1 overflow-x-auto">
            {links.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                className={({ isActive }) =>
                  cn(
                    'whitespace-nowrap border px-2.5 py-1.5 text-[10px] uppercase tracking-[0.1em]',
                    isActive ? 'border-ink bg-ink text-bone' : 'border-line text-muted',
                  )
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="px-4 py-8 sm:px-6 lg:px-10 lg:py-10">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
