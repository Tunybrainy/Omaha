import { Link } from 'react-router-dom';
import { ArrowRight, AlertTriangle } from 'lucide-react';
import { useAdminStats } from '@/features/admin/queries';
import { AdminPageHeader, Panel, StatCard, Td, Th } from '@/components/admin/AdminUI';
import { formatMoney } from '@/lib/money';
import { formatDate } from '@/lib/dates';
import { Badge, statusTone } from '@/components/ui/Badge';
import { Spinner } from '@/components/ui/Spinner';
import { ErrorState } from '@/components/ui/States';

export default function AdminDashboardPage() {
  const stats = useAdminStats();

  if (stats.isLoading) return <Spinner label="Loading dashboard" />;
  if (stats.isError || !stats.data) {
    return <ErrorState title="Dashboard unavailable" onRetry={() => void stats.refetch()} />;
  }

  const data = stats.data;
  const maxRevenue = Math.max(1, ...data.salesByDay.map((day) => day.revenue));

  return (
    <>
      <AdminPageHeader
        eyebrow="Overview"
        title="Store performance"
        description="Live figures from your PocketBase database. Revenue counts verified payments only."
        action={
          <Link
            to="/admin/orders"
            className="inline-flex items-center gap-2 border border-ink px-4 py-2 text-[10px] uppercase tracking-[0.14em] hover:bg-ink hover:text-bone"
          >
            Manage orders <ArrowRight className="size-3.5" />
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Revenue" value={formatMoney(data.totals.revenue)} note={`${data.totals.paidOrders} paid orders`} />
        <StatCard label="Orders" value={data.totals.orders} note={`${data.totals.pendingOrders} open`} />
        <StatCard label="Customers" value={data.totals.customers} note="Registered accounts" />
        <StatCard label="Products" value={data.totals.products} note={`${data.lowStock.length} low stock alerts`} accent={data.lowStock.length > 0} />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <Panel title="Revenue, last 14 days">
          <div className="flex h-48 items-end gap-1.5">
            {data.salesByDay.map((day) => (
              <div key={day.date} className="group relative flex h-full flex-1 flex-col justify-end">
                <div
                  className="min-h-[2px] bg-ink/80 transition-colors group-hover:bg-accent"
                  style={{ height: `${Math.max(2, (day.revenue / maxRevenue) * 100)}%` }}
                />
                <span className="pointer-events-none absolute -top-1 left-1/2 z-10 hidden -translate-x-1/2 whitespace-nowrap bg-ink px-2 py-1 text-[10px] text-bone group-hover:block">
                  {day.date.slice(5)} · {formatMoney(day.revenue)}
                </span>
              </div>
            ))}
          </div>
          <div className="mt-3 flex justify-between text-[10px] uppercase tracking-[0.1em] text-muted">
            <span>{data.salesByDay[0]?.date.slice(5)}</span>
            <span>Today</span>
          </div>
        </Panel>

        <Panel title="Order pipeline">
          <ul className="space-y-2 text-sm">
            {data.statusBreakdown.map((entry) => (
              <li key={entry.status} className="flex items-center justify-between gap-3 border-b border-line/60 pb-2 last:border-0">
                <Badge tone={statusTone(entry.status)}>{entry.status}</Badge>
                <span className="tabular-nums">{entry.count}</span>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <Panel
          title="Recent orders"
          action={
            <Link to="/admin/orders" className="text-[10px] uppercase tracking-[0.12em] text-muted hover:text-ink">
              All orders
            </Link>
          }
        >
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr>
                  <Th>Order</Th>
                  <Th>Customer</Th>
                  <Th>Status</Th>
                  <Th>Total</Th>
                </tr>
              </thead>
              <tbody>
                {data.recentOrders.map((order) => (
                  <tr key={order.id}>
                    <Td>
                      <Link to={`/admin/orders/${order.id}`} className="underline underline-offset-4">
                        {order.order_number}
                      </Link>
                      <p className="mt-0.5 text-[10px] text-muted">{formatDate(order.created)}</p>
                    </Td>
                    <Td>{order.customer_name}</Td>
                    <Td>
                      <Badge tone={statusTone(order.status)}>{order.status}</Badge>
                    </Td>
                    <Td className="tabular-nums">{formatMoney(order.total)}</Td>
                  </tr>
                ))}
                {!data.recentOrders.length ? (
                  <tr>
                    <Td className="text-muted">No orders yet.</Td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </Panel>

        <div className="space-y-6">
          <Panel title="Low stock">
            {data.lowStock.length ? (
              <ul className="space-y-2 text-sm">
                {data.lowStock.map((item) => (
                  <li key={`${item.type}-${item.id}`} className="flex items-center justify-between gap-3">
                    <span>
                      {item.name}
                      {item.variantLabel ? <span className="text-muted"> — {item.variantLabel}</span> : null}
                    </span>
                    <span className="inline-flex items-center gap-1 text-danger">
                      <AlertTriangle className="size-3" /> {item.stock}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted">Everything is comfortably in stock.</p>
            )}
            <Link to="/admin/inventory" className="mt-4 inline-block text-[10px] uppercase tracking-[0.12em] underline underline-offset-4">
              Adjust inventory
            </Link>
          </Panel>

          <Panel title="Top sellers">
            {data.topProducts.length ? (
              <ul className="space-y-2 text-sm">
                {data.topProducts.map((product) => (
                  <li key={`${product.productId}-${product.name}`} className="flex items-center justify-between gap-3">
                    <span className="truncate">{product.name}</span>
                    <span className="shrink-0 tabular-nums text-muted">{product.units} sold</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted">No paid orders yet.</p>
            )}
          </Panel>
        </div>
      </div>
    </>
  );
}
