import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useAdminCustomers } from '@/features/admin/queries';
import { adminService } from '@/services/adminService';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { formatDate } from '@/lib/dates';
import { formatMoney } from '@/lib/money';
import { AdminPageHeader, Panel, Td, Th } from '@/components/admin/AdminUI';
import { Badge, statusTone } from '@/components/ui/Badge';
import { Spinner } from '@/components/ui/Spinner';
import { Pagination } from '@/components/ui/Pagination';
import { EmptyState } from '@/components/ui/States';
import type { Customer } from '@/types/models';

export default function AdminCustomersPage() {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Customer | null>(null);
  const debounced = useDebouncedValue(search, 350);

  const customers = useAdminCustomers({ page, perPage: 20, search: debounced });
  const orders = useQuery({
    queryKey: ['admin', 'customer-orders', selected?.id],
    queryFn: () => adminService.customerOrders(selected!.id),
    enabled: Boolean(selected),
  });

  return (
    <>
      <AdminPageHeader
        eyebrow="People"
        title="Customers"
        description="Customer accounts stored in PocketBase. Contact details are visible to administrators only."
      />

      <div className="mb-5 max-w-xs">
        <label htmlFor="customer-search" className="sr-only">
          Search customers
        </label>
        <input
          id="customer-search"
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
            setPage(1);
          }}
          placeholder="Search name, email or phone"
          className="field h-10 text-sm"
        />
      </div>

      <Panel>
        {customers.isLoading ? (
          <Spinner />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px]">
              <thead>
                <tr>
                  <Th>Customer</Th>
                  <Th>Phone</Th>
                  <Th>Joined</Th>
                  <Th>Verified</Th>
                  <Th className="text-right">Orders</Th>
                </tr>
              </thead>
              <tbody>
                {customers.data?.items.map((customer) => (
                  <tr key={customer.id}>
                    <Td>
                      <p>{customer.name || '—'}</p>
                      <p className="text-[10px] text-muted">{customer.email}</p>
                    </Td>
                    <Td className="text-muted">{customer.phone || '—'}</Td>
                    <Td className="text-xs text-muted">{formatDate(customer.created)}</Td>
                    <Td>
                      <Badge tone={customer.verified ? 'success' : 'neutral'}>
                        {customer.verified ? 'Verified' : 'Unverified'}
                      </Badge>
                    </Td>
                    <Td className="text-right">
                      <button
                        type="button"
                        onClick={() => setSelected(customer)}
                        className="text-[10px] uppercase tracking-[0.12em] underline underline-offset-4"
                      >
                        View orders
                      </button>
                    </Td>
                  </tr>
                ))}
                {!customers.data?.items.length ? (
                  <tr>
                    <Td className="text-muted">No customers found.</Td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      {customers.data ? (
        <Pagination page={customers.data.page} totalPages={customers.data.totalPages} onChange={setPage} />
      ) : null}

      {selected ? (
        <div className="mt-6">
          <Panel
            title={`${selected.name || selected.email} — orders`}
            action={
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="text-[10px] uppercase tracking-[0.12em] text-muted hover:text-ink"
              >
                Close
              </button>
            }
          >
            {orders.isLoading ? (
              <Spinner />
            ) : orders.data?.length ? (
              <ul className="divide-y divide-line">
                {orders.data.map((order) => (
                  <li key={order.id} className="flex flex-wrap items-center gap-3 py-3">
                    <Link to={`/admin/orders/${order.id}`} className="underline underline-offset-4">
                      {order.order_number}
                    </Link>
                    <Badge tone={statusTone(order.status)}>{order.status}</Badge>
                    <span className="text-xs text-muted">{formatDate(order.created)}</span>
                    <span className="ml-auto text-sm tabular-nums">{formatMoney(order.total)}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState
                title="No orders yet"
                description="This customer has not placed an order."
              />
            )}
          </Panel>
        </div>
      ) : null}
    </>
  );
}
