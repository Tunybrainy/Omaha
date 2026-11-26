import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAdminOrders } from '@/features/admin/queries';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { ORDER_STATUSES, PAYMENT_STATUSES } from '@/lib/constants';
import { formatMoney } from '@/lib/money';
import { formatDate } from '@/lib/dates';
import { AdminPageHeader, Panel, Td, Th } from '@/components/admin/AdminUI';
import { Badge, statusTone } from '@/components/ui/Badge';
import { Spinner } from '@/components/ui/Spinner';
import { Pagination } from '@/components/ui/Pagination';

export default function AdminOrdersPage() {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [paymentStatus, setPaymentStatus] = useState('all');
  const [page, setPage] = useState(1);
  const debounced = useDebouncedValue(search, 350);

  const orders = useAdminOrders({ page, perPage: 20, search: debounced, status, paymentStatus });

  return (
    <>
      <AdminPageHeader
        eyebrow="Operations"
        title="Orders"
        description="Search, filter and open orders to manage fulfilment. Payment status changes only through verified Paystack transactions."
      />

      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        <div>
          <label htmlFor="order-search" className="sr-only">
            Search orders
          </label>
          <input
            id="order-search"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            placeholder="Search order number, name or email"
            className="field h-10 text-sm"
          />
        </div>
        <div>
          <label htmlFor="order-status" className="sr-only">
            Order status
          </label>
          <select
            id="order-status"
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              setPage(1);
            }}
            className="field h-10 text-sm"
          >
            <option value="all">All order statuses</option>
            {ORDER_STATUSES.map((entry) => (
              <option key={entry} value={entry}>
                {entry}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="payment-status" className="sr-only">
            Payment status
          </label>
          <select
            id="payment-status"
            value={paymentStatus}
            onChange={(event) => {
              setPaymentStatus(event.target.value);
              setPage(1);
            }}
            className="field h-10 text-sm"
          >
            <option value="all">All payment statuses</option>
            {PAYMENT_STATUSES.map((entry) => (
              <option key={entry} value={entry}>
                {entry}
              </option>
            ))}
          </select>
        </div>
      </div>

      <Panel>
        {orders.isLoading ? (
          <Spinner />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px]">
              <thead>
                <tr>
                  <Th>Order</Th>
                  <Th>Customer</Th>
                  <Th>Date</Th>
                  <Th>Status</Th>
                  <Th>Payment</Th>
                  <Th>Total</Th>
                  <Th />
                </tr>
              </thead>
              <tbody>
                {orders.data?.items.map((order) => (
                  <tr key={order.id}>
                    <Td>
                      <Link to={`/admin/orders/${order.id}`} className="underline underline-offset-4">
                        {order.order_number}
                      </Link>
                    </Td>
                    <Td>
                      <p>{order.customer_name}</p>
                      <p className="text-[10px] text-muted">{order.customer_email}</p>
                    </Td>
                    <Td className="whitespace-nowrap text-xs text-muted">{formatDate(order.created)}</Td>
                    <Td>
                      <Badge tone={statusTone(order.status)}>{order.status}</Badge>
                    </Td>
                    <Td>
                      <Badge tone={statusTone(order.payment_status)}>{order.payment_status}</Badge>
                    </Td>
                    <Td className="tabular-nums">{formatMoney(order.total)}</Td>
                    <Td className="text-right">
                      <Link to={`/admin/orders/${order.id}`} className="text-[10px] uppercase tracking-[0.12em] underline underline-offset-4">
                        Open
                      </Link>
                    </Td>
                  </tr>
                ))}
                {!orders.data?.items.length ? (
                  <tr>
                    <Td className="text-muted">No orders match those filters.</Td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      {orders.data ? <Pagination page={orders.data.page} totalPages={orders.data.totalPages} onChange={setPage} /> : null}
    </>
  );
}
