import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAdminInventoryLogs, useAdminProducts } from '@/features/admin/queries';
import { adminService } from '@/services/adminService';
import { inventorySchema } from '@/lib/validations';
import { formatDate } from '@/lib/dates';
import { errorMessage } from '@/lib/errors';
import { toast } from '@/stores/toast';
import { AdminPageHeader, Panel, StatCard, Td, Th } from '@/components/admin/AdminUI';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Field';
import { Spinner } from '@/components/ui/Spinner';
import { Badge } from '@/components/ui/Badge';

type Values = z.infer<typeof inventorySchema>;

export default function AdminInventoryPage() {
  const products = useAdminProducts({ page: 1, perPage: 100 });
  const logs = useAdminInventoryLogs();
  const queryClient = useQueryClient();
  const [productId, setProductId] = useState('');
  const [variantId, setVariantId] = useState('');

  const variants = useQuery({
    queryKey: ['admin', 'inventory-variants', productId],
    queryFn: () => adminService.variants(productId),
    enabled: Boolean(productId),
  });

  const form = useForm<Values>({
    resolver: zodResolver(inventorySchema),
    defaultValues: { adjustment: 0, reason: '' },
  });

  const adjust = useMutation({
    mutationFn: (values: Values) =>
      adminService.adjustInventory({
        productId,
        variantId: variantId || null,
        adjustment: values.adjustment,
        reason: values.reason,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin', 'products'] });
      void queryClient.invalidateQueries({ queryKey: ['admin', 'inventory-variants'] });
      void queryClient.invalidateQueries({ queryKey: ['admin', 'logs'] });
      void queryClient.invalidateQueries({ queryKey: ['admin', 'stats'] });
      form.reset({ adjustment: 0, reason: '' });
      toast.success('Stock adjusted.');
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const lowStock = (products.data?.items ?? []).filter((product) => product.stock <= 4);
  const totalUnits = (products.data?.items ?? []).reduce((total, product) => total + product.stock, 0);
  const selectedProduct = products.data?.items.find((product) => product.id === productId);

  return (
    <>
      <AdminPageHeader
        eyebrow="Operations"
        title="Inventory"
        description="Stock is reserved server-side at checkout to prevent overselling. Adjustments are logged with a reason."
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Total units" value={totalUnits} note="Across all products" />
        <StatCard label="Low stock" value={lowStock.length} note="Four units or fewer" accent={lowStock.length > 0} />
        <StatCard label="Products" value={products.data?.totalItems ?? 0} note="Including drafts" />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_1.3fr]">
        <Panel title="Record an adjustment">
          <form onSubmit={form.handleSubmit((values) => adjust.mutate(values))} className="space-y-4" noValidate>
            <Select label="Product" value={productId} onChange={(event) => { setProductId(event.target.value); setVariantId(''); }}>
              <option value="">Select a product</option>
              {products.data?.items.map((product) => (
                <option key={product.id} value={product.id}>
                  {product.name} ({product.stock} in stock)
                </option>
              ))}
            </Select>

            {productId && variants.data?.length ? (
              <Select label="Variant (optional)" value={variantId} onChange={(event) => setVariantId(event.target.value)}>
                <option value="">All / base stock</option>
                {variants.data.map((variant) => (
                  <option key={variant.id} value={variant.id}>
                    {[variant.color, variant.size].filter(Boolean).join(' · ')} ({variant.stock})
                  </option>
                ))}
              </Select>
            ) : null}

            <div>
              <label htmlFor="adjustment" className="field-label">
                Adjustment
              </label>
              <input
                id="adjustment"
                type="number"
                step={1}
                className="field text-sm"
                placeholder="e.g. 5 to add, -2 to remove"
                {...form.register('adjustment', { valueAsNumber: true })}
                aria-invalid={Boolean(form.formState.errors.adjustment) || undefined}
              />
              {form.formState.errors.adjustment ? (
                <p className="mt-1 text-xs text-danger">{form.formState.errors.adjustment.message}</p>
              ) : (
                <p className="mt-1 text-xs text-muted">
                  {selectedProduct ? `Current stock: ${selectedProduct.stock}` : 'Choose a product first.'}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="reason" className="field-label">
                Reason
              </label>
              <input
                id="reason"
                className="field text-sm"
                placeholder="Restock, damaged, stocktake…"
                {...form.register('reason')}
                aria-invalid={Boolean(form.formState.errors.reason) || undefined}
              />
              {form.formState.errors.reason ? (
                <p className="mt-1 text-xs text-danger">{form.formState.errors.reason.message}</p>
              ) : null}
            </div>

            <Button type="submit" loading={adjust.isPending} disabled={!productId}>
              Apply adjustment
            </Button>
          </form>
        </Panel>

        <Panel title="Low stock">
          {lowStock.length ? (
            <ul className="space-y-2 text-sm">
              {lowStock.map((product) => (
                <li key={product.id} className="flex items-center justify-between gap-3">
                  <span>{product.name}</span>
                  <Badge tone={product.stock === 0 ? 'danger' : 'warning'}>{product.stock} left</Badge>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted">No products at or below the low-stock threshold.</p>
          )}
        </Panel>
      </div>

      <div className="mt-6">
        <Panel title="Inventory log">
          {logs.isLoading ? (
            <Spinner />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[620px]">
                <thead>
                  <tr>
                    <Th>Date</Th>
                    <Th>Product</Th>
                    <Th>Variant</Th>
                    <Th>Change</Th>
                    <Th>Reason</Th>
                    <Th>By</Th>
                  </tr>
                </thead>
                <tbody>
                  {logs.data?.map((log) => (
                    <tr key={log.id}>
                      <Td className="whitespace-nowrap text-xs text-muted">{formatDate(log.created)}</Td>
                      <Td>{log.expand?.product?.name ?? log.product ?? '—'}</Td>
                      <Td className="text-xs text-muted">
                        {log.expand?.variant
                          ? [log.expand.variant.color, log.expand.variant.size].filter(Boolean).join(' · ')
                          : '—'}
                      </Td>
                      <Td className={log.adjustment < 0 ? 'text-danger' : 'text-success'}>
                        {log.adjustment > 0 ? `+${log.adjustment}` : log.adjustment}
                      </Td>
                      <Td className="text-xs text-muted">{log.reason}</Td>
                      <Td className="text-xs text-muted">
                        {log.expand?.admin?.name || log.expand?.admin?.email || 'System'}
                      </Td>
                    </tr>
                  ))}
                  {!logs.data?.length ? (
                    <tr>
                      <Td className="text-muted">No inventory changes logged yet.</Td>
                    </tr>
                  ) : null}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      </div>
    </>
  );
}
