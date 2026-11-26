import { useEffect, useState, type FormEvent } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Menu, Search, ShoppingBag, User, X, Heart } from 'lucide-react';
import { brand } from '@/config/brand';
import { useCategories, useStoreSettings } from '@/features/products/queries';
import { cartCount, useCartStore } from '@/stores/cart';
import { useAuthStore } from '@/stores/auth';
import { cn } from '@/lib/utils';
import { Logo } from '@/components/ui/Logo';

function useLockBody(locked: boolean) {
  useEffect(() => {
    if (!locked) return;
    const original = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = original;
    };
  }, [locked]);
}

export function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const navigate = useNavigate();
  const cartItems = useCartStore((state) => cartCount(state.items));
  const user = useAuthStore((state) => state.user);
  const settings = useStoreSettings();
  const categories = useCategories();

  useLockBody(menuOpen || searchOpen);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
        setSearchOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const announcement = settings.data?.announcement || brand.policies.shippingSummary;
  const navigation = [
    { label: 'Shop all', to: '/shop' },
    ...(categories.data ?? []).slice(0, 5).map((category) => ({
      label: category.name,
      to: `/shop?category=${category.slug}`,
    })),
  ];

  const onSearch = (event: FormEvent) => {
    event.preventDefault();
    const term = query.trim();
    setSearchOpen(false);
    navigate(term ? `/shop?search=${encodeURIComponent(term)}` : '/shop');
  };

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    cn(
      'text-[11px] uppercase tracking-[0.18em] transition-colors hover:text-ink',
      isActive ? 'text-ink' : 'text-muted',
    );

  return (
    <>
      <div className="bg-ink text-bone">
        <div className="container-page flex h-9 items-center justify-center">
          <p className="text-center text-[10px] uppercase tracking-[0.2em] text-bone/80">{announcement}</p>
        </div>
      </div>

      <header className="sticky top-0 z-40 border-b border-line bg-bone/95 backdrop-blur-[2px]">
        <div className="container-page flex h-[72px] items-center justify-between gap-4">
          <div className="flex items-center gap-3 lg:hidden">
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              className="-ml-2 flex size-10 items-center justify-center text-ink"
              aria-label="Open menu"
              aria-expanded={menuOpen}
            >
              <Menu className="size-5" strokeWidth={1.5} />
            </button>
          </div>

          <Logo className="lg:flex-1" />

          <nav aria-label="Main" className="hidden items-center gap-8 lg:flex">
            {navigation.map((item) => (
              <NavLink key={item.to} to={item.to} className={linkClass} end={item.to === '/shop'}>
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex flex-1 items-center justify-end gap-1 sm:gap-2">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="flex size-10 items-center justify-center text-ink transition-colors hover:bg-ink/5"
              aria-label="Search products"
            >
              <Search className="size-[19px]" strokeWidth={1.4} />
            </button>
            <Link
              to={user ? '/wishlist' : '/login?redirect=/wishlist'}
              className="hidden size-10 items-center justify-center text-ink transition-colors hover:bg-ink/5 sm:flex"
              aria-label="Wishlist"
            >
              <Heart className="size-[19px]" strokeWidth={1.4} />
            </Link>
            <Link
              to={user ? '/account' : '/login'}
              className="flex size-10 items-center justify-center text-ink transition-colors hover:bg-ink/5"
              aria-label={user ? 'Your account' : 'Sign in'}
            >
              <User className="size-[19px]" strokeWidth={1.4} />
            </Link>
            <Link
              to="/cart"
              className="relative flex size-10 items-center justify-center text-ink transition-colors hover:bg-ink/5"
              aria-label={`Shopping bag, ${cartItems} ${cartItems === 1 ? 'item' : 'items'}`}
            >
              <ShoppingBag className="size-[19px]" strokeWidth={1.4} />
              {cartItems > 0 ? (
                <span className="absolute -right-0.5 -top-0.5 flex size-4 items-center justify-center bg-accent text-[9px] leading-none text-accent-contrast">
                  {cartItems > 9 ? '9+' : cartItems}
                </span>
              ) : null}
            </Link>
          </div>
        </div>
      </header>

      {menuOpen ? (
        <div className="fixed inset-0 z-[60] bg-bone lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="flex h-[72px] items-center justify-between border-b border-line px-5">
            <Logo onClick={() => setMenuOpen(false)} />
            <button
              type="button"
              onClick={() => setMenuOpen(false)}
              className="flex size-10 items-center justify-center"
              aria-label="Close menu"
            >
              <X className="size-5" strokeWidth={1.5} />
            </button>
          </div>
          <div className="overflow-y-auto px-5 py-8">
            <nav aria-label="Mobile" className="flex flex-col">
              {navigation.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  className="border-b border-line py-4 font-display text-2xl"
                  onClick={() => setMenuOpen(false)}
                >
                  {item.label}
                </Link>
              ))}
            </nav>
            <div className="mt-8 flex flex-col gap-4 text-sm">
              <Link to={user ? '/account' : '/login'} onClick={() => setMenuOpen(false)}>
                {user ? 'Your account' : 'Sign in'}
              </Link>
              <Link to="/wishlist" onClick={() => setMenuOpen(false)}>
                Wishlist
              </Link>
              <Link to="/orders/track" onClick={() => setMenuOpen(false)}>
                Track an order
              </Link>
              <a href={`mailto:${brand.contact.email}`}>{brand.contact.email}</a>
            </div>
          </div>
        </div>
      ) : null}

      {searchOpen ? (
        <div className="fixed inset-0 z-[60] bg-bone" role="dialog" aria-modal="true" aria-label="Search">
          <div className="container-page flex h-[72px] items-center justify-between border-b border-line">
            <span className="eyebrow">Search</span>
            <button
              type="button"
              onClick={() => setSearchOpen(false)}
              className="flex size-10 items-center justify-center"
              aria-label="Close search"
            >
              <X className="size-5" strokeWidth={1.5} />
            </button>
          </div>
          <div className="container-page py-10">
            <form onSubmit={onSearch} role="search">
              <label htmlFor="site-search" className="sr-only">
                Search products
              </label>
              <div className="flex items-center gap-4 border-b border-ink/30 pb-4">
                <Search className="size-5 text-muted" strokeWidth={1.4} aria-hidden="true" />
                <input
                  id="site-search"
                  autoFocus
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search totes, crossbody, leather…"
                  className="w-full border-0 bg-transparent font-display text-2xl focus:outline-none sm:text-4xl"
                />
              </div>
              <button
                type="submit"
                className="mt-6 bg-ink px-6 py-3 text-[11px] uppercase tracking-[0.18em] text-bone"
              >
                Search the collection
              </button>
            </form>
            <p className="mt-8 max-w-md text-sm text-muted">
              Try “tote”, “leather”, “travel” or a colour like “cognac”.
            </p>
          </div>
        </div>
      ) : null}
    </>
  );
}
