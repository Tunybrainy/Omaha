import { Link } from 'react-router-dom';
import { formatDate } from '@/lib/dates';
import { formatMoney } from '@/lib/money';
import type { Order, OrderItem } from '@/types/models';
import { Badge, statusTone } from '@/components/ui/Badge';

export function OrderDetailsCard({
  order,
  items,
  admin = false,
}: {
  order: Order;
  items: OrderItem[];
  admin?: boolean;
}) {
  return (
    <div className="grid gap-8 lg:grid-cols-[1.4fr_0.9fr]">
      <div>
        <div className="flex flex-wrap items-center gap-2 border-b border-line pb-4">
          <h2 className="font-display text-2xl">{order.order_number}</h2>
          <Badge tone={statusTone(order.status)}>{order.status}</Badge>
          <Badge tone={statusTone(order.payment_status)}>Payment {order.payment_status}</Badge>
          <span className="ml-auto text-xs text-muted">{formatDate(order.created)}</span>
        </div>

        <ul className="divide-y divide-line">
          {items.map((item) => (
            <li key={item.id} className="flex gap-4 py-4">
              <div className="w-16 shrink-0 overflow-hidden bg-line/30">
                {item.product_image ? (
                  <img src={item.product_image} alt="" className="aspect-[3/4] w-full object-cover" loading="lazy" />
                ) : (
                  <div className="aspect-[3/4] w-full" />
                )}
              </div>
              <div className="flex flex-1 items-start justify-between gap-4">
                <div>
                  <p className="text-sm">{item.product_name}</p>
                  {item.variant_label ? <p className="mt-0.5 text-xs text-muted">{item.variant_label}</p> : null}
                  <p className="mt-0.5 text-xs text-muted">
                    Qty {item.quantity} × {formatMoney(item.unit_price)}
                  </p>
                  {item.sku ? <p className="mt-0.5 text-[10px] uppercase tracking-[0.12em] text-muted">SKU {item.sku}</p> : null}
                </div>
                <p className="text-sm tabular-nums">{formatMoney(item.total)}</p>
              </div>
            </li>
          ))}
        </ul>

        <dl className="mt-2 space-y-2 border-t border-line pt-4 text-sm">
          <div className="flex justify-between">
            <dt className="text-muted">Subtotal</dt>
            <dd className="tabular-nums">{formatMoney(order.subtotal)}</dd>
          </div>
          {order.discount ? (
            <div className="flex justify-between text-accent">
              <dt>Discount {order.coupon_code ? `(${order.coupon_code})` : ''}</dt>
              <dd className="tabular-nums">−{formatMoney(order.discount)}</dd>
            </div>
          ) : null}
          <div className="flex justify-between">
            <dt className="text-muted">Shipping</dt>
            <dd className="tabular-nums">{order.shipping_fee ? formatMoney(order.shipping_fee) : 'Complimentary'}</dd>
          </div>
          {order.tax ? (
            <div className="flex justify-between">
              <dt className="text-muted">Tax</dt>
              <dd className="tabular-nums">{formatMoney(order.tax)}</dd>
            </div>
          ) : null}
          <div className="flex justify-between border-t border-line pt-3 text-base">
            <dt>Total</dt>
            <dd className="tabular-nums">{formatMoney(order.total)}</dd>
          </div>
        </dl>

        {!admin ? (
          <Link
            to={`/account/orders/${order.id}`}
            className="mt-5 inline-block text-[10px] uppercase tracking-[0.14em] underline underline-offset-4"
          >
            View order in your account
          </Link>
        ) : null}
      </div>

      <aside className="space-y-6 text-sm">
        <div>
          <h3 className="eyebrow mb-3">Delivery</h3>
          <address className="space-y-1 not-italic text-muted">
            <p className="text-ink">{order.shipping_address?.recipient_name || order.customer_name}</p>
            <p>{order.shipping_address?.address}</p>
            <p>
              {[order.shipping_address?.city, order.shipping_address?.state].filter(Boolean).join(', ')}
            </p>
            <p>{order.shipping_address?.country}</p>
            {order.shipping_address?.postal_code ? <p>{order.shipping_address.postal_code}</p> : null}
            <p className="pt-2">{order.customer_phone}</p>
            <p>{order.customer_email}</p>
          </address>
          {order.shipping_address?.instructions ? (
            <p className="mt-3 border-l border-line pl-3 text-xs text-muted">
              “{order.shipping_address.instructions}”
            </p>
          ) : null}
        </div>

        <div>
          <h3 className="eyebrow mb-3">Payment</h3>
          <p className="text-muted">
            {order.payment_provider === 'monnify'
              ? 'Card, transfer or USSD via Monnify'
              : order.payment_provider === 'paystack'
                ? 'Card via Paystack (legacy)'
                : 'Manual'}
            {order.payment_reference ? (
              <>
                <br />
                <span className="text-xs">Ref {order.payment_reference}</span>
              </>
            ) : null}
          </p>
          {order.paid_at ? <p className="mt-2 text-xs text-muted">Paid {formatDate(order.paid_at)}</p> : null}
        </div>

        {order.tracking_number ? (
          <div>
            <h3 className="eyebrow mb-3">Tracking</h3>
            <p className="text-muted">{order.tracking_number}</p>
          </div>
        ) : null}

        {order.notes ? (
          <div>
            <h3 className="eyebrow mb-3">Notes</h3>
            <p className="text-muted">{order.notes}</p>
          </div>
        ) : null}
      </aside>
    </div>
  );
}
