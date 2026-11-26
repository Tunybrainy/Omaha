import { Link } from 'react-router-dom';
import { brand } from '@/config/brand';
import { NewsletterForm } from './NewsletterForm';
import { Logo } from '@/components/ui/Logo';

const shopLinks = [
  { label: 'All bags', to: '/shop' },
  { label: 'Totes', to: '/shop?category=totes' },
  { label: 'Shoulder bags', to: '/shop?category=shoulder-bags' },
  { label: 'Backpacks', to: '/shop?category=backpacks' },
  { label: 'Travel', to: '/shop?category=travel' },
  { label: 'Small goods', to: '/shop?category=small-goods' },
];

const helpLinks = [
  { label: 'Track an order', to: '/orders/track' },
  { label: 'Shipping & delivery', to: '/shipping' },
  { label: 'Returns & refunds', to: '/returns' },
  { label: 'FAQ', to: '/faq' },
  { label: 'Contact', to: '/contact' },
];

const companyLinks = [
  { label: 'About', to: '/about' },
  { label: 'Privacy', to: '/privacy' },
  { label: 'Terms', to: '/terms' },
];

export function Footer() {
  return (
    <footer className="mt-24 border-t border-line bg-paper">
      <div className="container-page py-16">
        <div className="grid gap-12 lg:grid-cols-[1.3fr_1fr_1fr_1.2fr]">
          <div>
            <Logo />
            <p className="mt-5 max-w-xs text-sm leading-relaxed text-muted">{brand.description}</p>
            <address className="mt-6 space-y-1 text-sm not-italic text-muted">
              {brand.contact.addressLines.map((line) => (
                <p key={line}>{line}</p>
              ))}
              <p>
                <a className="link-underline" href={`mailto:${brand.contact.email}`}>
                  {brand.contact.email}
                </a>
              </p>
              <p>
                <a className="link-underline" href={`tel:${brand.contact.phone.replace(/\s/g, '')}`}>
                  {brand.contact.phone}
                </a>
              </p>
            </address>
          </div>

          <nav aria-label="Shop">
            <h2 className="eyebrow mb-5">Shop</h2>
            <ul className="space-y-3 text-sm">
              {shopLinks.map((item) => (
                <li key={item.to}>
                  <Link to={item.to} className="text-muted transition-colors hover:text-ink">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Help">
            <h2 className="eyebrow mb-5">Help</h2>
            <ul className="space-y-3 text-sm">
              {helpLinks.map((item) => (
                <li key={item.to}>
                  <Link to={item.to} className="text-muted transition-colors hover:text-ink">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div>
            <h2 className="eyebrow mb-5">The occasional letter</h2>
            <p className="mb-5 text-sm text-muted">
              New pieces, restocks and notes from the atelier. No noise.
            </p>
            <NewsletterForm />
          </div>
        </div>

        <div className="mt-14 flex flex-col gap-6 border-t border-line pt-6 text-xs text-muted md:flex-row md:items-center md:justify-between">
          <p>
            © {new Date().getFullYear()} {brand.legalName}. All rights reserved.
          </p>
          <nav aria-label="Legal" className="flex flex-wrap gap-x-6 gap-y-2">
            {companyLinks.map((item) => (
              <Link key={item.to} to={item.to} className="transition-colors hover:text-ink">
                {item.label}
              </Link>
            ))}
          </nav>
          <ul className="flex gap-4">
            {brand.social.map((social) => (
              <li key={social.label}>
                <a
                  href={social.href}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="transition-colors hover:text-ink"
                >
                  {social.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}
