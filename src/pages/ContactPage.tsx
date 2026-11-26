import { usePageMeta } from '@/hooks/usePageMeta';
import { brand } from '@/config/brand';
import { PageHeader } from '@/components/layout/PageHeader';

export default function ContactPage() {
  usePageMeta({ title: 'Contact' });

  return (
    <>
      <PageHeader
        eyebrow="Customer care"
        title="Talk to us"
        description="Questions about an order, a repair, or a piece you have your eye on? We answer every message ourselves."
      />
      <div className="container-page grid gap-12 py-12 lg:grid-cols-2 lg:py-16">
        <div className="space-y-8">
          <div>
            <h2 className="eyebrow mb-3">Email</h2>
            <a className="font-display text-2xl underline decoration-line underline-offset-4" href={`mailto:${brand.contact.email}`}>
              {brand.contact.email}
            </a>
            <p className="mt-2 text-sm text-muted">Orders and repairs: {brand.contact.ordersEmail}</p>
          </div>
          <div>
            <h2 className="eyebrow mb-3">Phone & WhatsApp</h2>
            <p className="text-lg">{brand.contact.phone}</p>
            <a
              className="mt-1 inline-block text-sm text-muted underline underline-offset-4"
              href={`https://wa.me/${brand.contact.whatsapp.replace(/[^0-9]/g, '')}`}
              target="_blank"
              rel="noreferrer noopener"
            >
              Message us on WhatsApp
            </a>
          </div>
          <div>
            <h2 className="eyebrow mb-3">Studio</h2>
            <address className="space-y-1 text-sm not-italic text-muted">
              {brand.contact.addressLines.map((line) => (
                <p key={line}>{line}</p>
              ))}
            </address>
            <p className="mt-2 text-sm text-muted">{brand.contact.hours}</p>
          </div>
        </div>

        <div className="border border-line bg-paper p-6 lg:p-8">
          <h2 className="font-display text-2xl">Before you write</h2>
          <ul className="mt-5 space-y-4 text-sm text-muted">
            <li>
              <span className="text-ink">Order status —</span> track your order with your order number and
              email on the <a href="/orders/track" className="link-underline text-ink">tracking page</a>.
            </li>
            <li>
              <span className="text-ink">Returns —</span> email us within 14 days of delivery with your order
              number and we will send instructions.
            </li>
            <li>
              <span className="text-ink">Repairs —</span> send photographs of the piece and the issue. We
              repair our leather bags for their lifetime.
            </li>
            <li>
              <span className="text-ink">Wholesale & press —</span> write to {brand.contact.email} with a short
              note about your project.
            </li>
          </ul>
          <p className="mt-6 text-xs text-muted">
            We reply within one working day, Monday to Friday, {brand.contact.hours.toLowerCase()}.
          </p>
        </div>
      </div>
    </>
  );
}
