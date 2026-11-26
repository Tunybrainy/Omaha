import { Link } from 'react-router-dom';
import { useMyOrders } from '@/features/orders/queries';
import { formatDate } from '@/lib/dates';
import { formatMoney } from '@/lib/money';
import { Badge, statusTone } from '@/components/ui/Badge';
import { Spinner } from '@/components/ui/Spinner';
import { EmptyState } from '@/components/ui/States';
import { buttonClass } from '@/components/ui/Button';

export default function AccountOrdersPage() {
  const orders = useMyOrders();

  return (
    <div>
      <div className="border-b border-line pb-4">
        <h2 className="font-display text-2xl">Orders</h2>
        <p className="mt-1 text-sm text-muted">Every order and its current status.</p>
      </div>

      {orders.isLoading ? (
        <div className="mt-6">
          <Spinner />
        </div>
      ) : orders.data?.length ? (
        <ul className="divide-y divide-line">
          {orders.data.map((order) => (
            <li key={order.id}>
              <Link to={`/account/orders/${order.id}`} className="grid gap-3 py-5 sm:grid-cols-[1fr_auto_auto] sm:items-center">
                <div>
                  <p className="font-display text-xl">{order.order_number}</p>
                  <p className="mt-1 text-xs text-muted">{formatDate(order.created)}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Badge tone={statusTone(order.status)}>{order.status}</Badge>
                  <Badge tone={statusTone(order.payment_status)}>Payment {order.payment_status}</Badge>
                </div>
                <p className="text-sm tabular-nums sm:text-right">{formatMoney(order.total)}</p>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-8">
          <EmptyState
            title="No orders yet"
            description="When you place an order it will appear here, with delivery updates."
            action={
              <Link to="/shop" className={buttonClass('primary')}>
                Shop the collection
              </Link>
            }
          />
        </div>
      )}
    </div>
  );
}
