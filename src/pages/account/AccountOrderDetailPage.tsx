import { Link, useParams } from 'react-router-dom';
import { useMyOrder } from '@/features/orders/queries';
import { PageLoader } from '@/components/ui/Spinner';
import { EmptyState } from '@/components/ui/States';
import { OrderDetailsCard } from '@/components/orders/OrderDetailsCard';
import { buttonClass } from '@/components/ui/Button';

export default function AccountOrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const order = useMyOrder(id);

  if (order.isLoading) return <PageLoader label="Loading order" />;

  if (!order.data) {
    return (
      <EmptyState
        title="Order not found"
        description="This order may belong to another account, or the link is no longer valid."
        action={
          <Link to="/account/orders" className={buttonClass('secondary')}>
            Back to orders
          </Link>
        }
      />
    );
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between border-b border-line pb-4">
        <h2 className="font-display text-2xl">Order details</h2>
        <Link to="/account/orders" className="text-[10px] uppercase tracking-[0.14em] text-muted hover:text-ink">
          All orders
        </Link>
      </div>
      <OrderDetailsCard order={order.data.order} items={order.data.items} admin />
    </div>
  );
}
