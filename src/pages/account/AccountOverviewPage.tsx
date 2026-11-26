import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useMyOrders } from '@/features/orders/queries';
import { useWishlist } from '@/features/wishlist/queries';
import { useAddresses } from '@/features/account/queries';
import { useAuthStore } from '@/stores/auth';
import { formatMoney } from '@/lib/money';
import { formatDate } from '@/lib/dates';
import { Badge, statusTone } from '@/components/ui/Badge';
import { Spinner } from '@/components/ui/Spinner';

export default function AccountOverviewPage() {
  const user = useAuthStore((state) => state.user);
  const orders = useMyOrders();
  const wishlist = useWishlist();
  const addresses = useAddresses();

  const totalSpent =
    orders.data
      ?.filter((order) => order.payment_status === 'paid')
      .reduce((total, order) => total + order.total, 0) ?? 0;

  const defaultAddress = addresses.data?.find((address) => address.is_default) ?? addresses.data?.[0];

  return (
    <div className="space-y-10">
      <section className="grid gap-4 sm:grid-cols-3">
        {[
          { label: 'Orders', value: orders.data?.length ?? 0, to: '/account/orders' },
          { label: 'Wishlist', value: wishlist.data?.length ?? 0, to: '/wishlist' },
          {
            label: 'Lifetime spend',
            value: formatMoney(totalSpent),
            to: '/account/orders',
          },
        ].map((card) => (
          <Link key={card.label} to={card.to} className="border border-line bg-paper p-5 transition-colors hover:border-ink">
            <p className="eyebrow">{card.label}</p>
            <p className="mt-3 font-display text-3xl tabular-nums">{card.value}</p>
          </Link>
        ))}
      </section>

      <section>
        <div className="mb-4 flex items-end justify-between border-b border-line pb-3">
          <h2 className="font-display text-2xl">Recent orders</h2>
          <Link to="/account/orders" className="text-[10px] uppercase tracking-[0.14em] text-muted hover:text-ink">
            View all
          </Link>
        </div>
        {orders.isLoading ? (
          <Spinner />
        ) : orders.data?.length ? (
          <ul className="divide-y divide-line">
            {orders.data.slice(0, 4).map((order) => (
              <li key={order.id}>
                <Link to={`/account/orders/${order.id}`} className="flex flex-wrap items-center gap-3 py-4 hover:bg-paper/60">
                  <span className="font-display text-lg">{order.order_number}</span>
                  <Badge tone={statusTone(order.status)}>{order.status}</Badge>
                  <span className="text-xs text-muted">{formatDate(order.created)}</span>
                  <span className="ml-auto text-sm tabular-nums">{formatMoney(order.total)}</span>
                  <ArrowRight className="size-3.5 text-muted" />
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted">
            No orders yet. <Link to="/shop" className="link-underline text-ink">Start with the collection.</Link>
          </p>
        )}
      </section>

      <section className="grid gap-6 sm:grid-cols-2">
        <div className="border border-line bg-paper p-5">
          <h2 className="eyebrow mb-3">Profile</h2>
          <p className="text-sm">{user?.name || '—'}</p>
          <p className="text-sm text-muted">{user?.email}</p>
          <p className="text-sm text-muted">{user?.phone || 'No phone saved'}</p>
          <Link to="/account/profile" className="mt-4 inline-block text-[10px] uppercase tracking-[0.14em] underline underline-offset-4">
            Edit profile
          </Link>
        </div>
        <div className="border border-line bg-paper p-5">
          <h2 className="eyebrow mb-3">Default address</h2>
          {defaultAddress ? (
            <>
              <p className="text-sm">{defaultAddress.recipient_name}</p>
              <p className="text-sm text-muted">{defaultAddress.address}</p>
              <p className="text-sm text-muted">
                {defaultAddress.city}, {defaultAddress.state}
              </p>
            </>
          ) : (
            <p className="text-sm text-muted">No address saved yet.</p>
          )}
          <Link to="/account/addresses" className="mt-4 inline-block text-[10px] uppercase tracking-[0.14em] underline underline-offset-4">
            Manage addresses
          </Link>
        </div>
      </section>
    </div>
  );
}
