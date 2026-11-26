import { Link, Outlet } from 'react-router-dom';
import { brand } from '@/config/brand';
import { Logo } from '@/components/ui/Logo';

export function AuthLayout() {
  return (
    <div className="flex min-h-dvh flex-col">
      <div className="container-page flex h-20 items-center justify-between">
        <Logo />
        <Link to="/shop" className="text-[11px] uppercase tracking-[0.18em] text-muted hover:text-ink">
          Back to shop
        </Link>
      </div>
      <main id="main" className="flex flex-1 items-center justify-center px-5 py-12">
        <div className="w-full max-w-md">
          <Outlet />
        </div>
      </main>
      <footer className="border-t border-line py-6">
        <div className="container-page flex flex-col items-center justify-between gap-2 text-xs text-muted sm:flex-row">
          <span>
            © {new Date().getFullYear()} {brand.legalName}
          </span>
          <a href={`mailto:${brand.contact.email}`} className="link-underline">
            {brand.contact.email}
          </a>
        </div>
      </footer>
    </div>
  );
}
