import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, RefreshCcw } from 'lucide-react';
import { useAdminOrder } from '@/features/admin/queries';
import { adminService } from '@/services/adminService';
import { queryKeys } from '@/lib/query-keys';
import { ORDER_STATUSES } from '@/lib/constants';
import { formatMoney } from '@/lib/money';
import { errorMessage } from '@/lib/errors';
import { toast } from '@/stores/toast';
import { AdminPageHeader, Panel } from '@/components/admin/AdminUI';
import { OrderDetailsCard } from '@/components/orders/OrderDetailsCard';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Spinner';
import { EmptyState } from '@/components/ui/States';
import type { Order, OrderStatus } from '@/types/models';

export default function AdminOrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const order = useAdminOrder(id);

  if (order.isLoading) return <Spinner label="Loading order" />;
  if (!order.data) {
    return (
      <EmptyState
        title="Order not found"
        action={
          <Link to="/admin/orders" className="text-[10px] uppercase tracking-[0.14em] underline underline-offset-4">
            Back to orders
          </Link>
        }
      />
    );
  }

  const { order: record, items } = order.data;

  return (
    <>
      <AdminPageHeader
        eyebrow="Order"
        title={record.order_number}
        description={`Placed ${record.created}. ${formatMoney(record.total)} total.`}
        action={
          <Link to="/admin/orders" className="inline-flex items-center gap-2 text-[10px] uppercase tracking-[0.14em] text-muted hover:text-ink">
            <ArrowLeft className="size-3.5" /> All orders
          </Link>
        }
      />

      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <div className="border border-line bg-paper p-5">
          <OrderDetailsCard order={record} items={items} admin />
        </div>

        <OrderEditor order={record} />
      </div>
    </>
  );
}

function OrderEditor({ order }: { order: Order }) {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<OrderStatus>(order.status);
  const [tracking, setTracking] = useState(order.tracking_number || '');
  const [notes, setNotes] = useState(order.notes || '');

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.admin.order(order.id) });
    void queryClient.invalidateQueries({ queryKey: ['admin', 'orders'] });
    void queryClient.invalidateQueries({ queryKey: queryKeys.admin.stats });
  };

  const update = useMutation({
    mutationFn: () => adminService.updateOrderStatus(order.id, { status, tracking_number: tracking, notes }),
    onSuccess: () => {
      invalidate();
      toast.success('Order updated.');
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const refund = useMutation({
    mutationFn: () => adminService.refundOrder(order.id),
    onSuccess: () => {
      invalidate();
      toast.success('Refund recorded and stock restored.');
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const closed = order.payment_status === 'refunded';

  return (
    <div className="space-y-6">
      <Panel title="Fulfilment">
        <div className="space-y-4">
          <div>
            <label htmlFor="order-status-update" className="field-label">
              Order status
            </label>
            <select
              id="order-status-update"
              value={status}
              onChange={(event) => setStatus(event.target.value as OrderStatus)}
              className="field text-sm"
              disabled={closed}
            >
              {ORDER_STATUSES.filter((entry) => entry !== 'refunded').map((entry) => (
                <option key={entry} value={entry}>
                  {entry}
                </option>
              ))}
            </select>
            <p className="mt-2 text-[10px] text-muted">
              Cancelling an order restores reserved stock. Payment status is managed only by verified
              Paystack transactions or refunds.
            </p>
          </div>
          <div>
            <label htmlFor="tracking" className="field-label">
              Tracking number
            </label>
            <input
              id="tracking"
              value={tracking}
              onChange={(event) => setTracking(event.target.value)}
              className="field text-sm"
              placeholder="Courier tracking reference"
            />
          </div>
          <div>
            <label htmlFor="notes" className="field-label">
              Internal notes
            </label>
            <textarea
              id="notes"
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              className="field min-h-24 text-sm"
            />
          </div>
          <Button onClick={() => update.mutate()} loading={update.isPending} disabled={closed}>
            Save order
          </Button>
        </div>
      </Panel>

      <Panel title="Payment">
        <dl className="space-y-2 text-sm">
          <div className="flex justify-between">
            <dt className="text-muted">Status</dt>
            <dd className="capitalize">{order.payment_status}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted">Provider</dt>
            <dd className="capitalize">{order.payment_provider}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-muted">Reference</dt>
            <dd className="break-all text-right text-xs">{order.payment_reference || '—'}</dd>
          </div>
        </dl>
        {order.payment_status === 'paid' ? (
          <Button
            variant="danger"
            size="sm"
            className="mt-4"
            loading={refund.isPending}
            onClick={() => {
              if (window.confirm('Refund this order? Stock will be restored and the payment marked refunded.')) {
                refund.mutate();
              }
            }}
          >
            <RefreshCcw className="size-3.5" /> Refund order
          </Button>
        ) : null}
      </Panel>

      <Panel title="Customer">
        <p className="text-sm">{order.customer_name}</p>
        <p className="text-sm text-muted">{order.customer_email}</p>
        <p className="text-sm text-muted">{order.customer_phone}</p>
      </Panel>
    </div>
  );
}
