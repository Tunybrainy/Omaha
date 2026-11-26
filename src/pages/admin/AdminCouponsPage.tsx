import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus, Trash2 } from 'lucide-react';
import { useAdminCoupons } from '@/features/admin/queries';
import { adminService } from '@/services/adminService';
import { couponSchema } from '@/lib/validations';
import { formatMoney, koboToNaira, nairaToKobo } from '@/lib/money';
import { formatDate } from '@/lib/dates';
import { errorMessage } from '@/lib/errors';
import { toast } from '@/stores/toast';
import { AdminPageHeader, Panel, Td, Th } from '@/components/admin/AdminUI';
import { Button } from '@/components/ui/Button';
import { Input, Select } from '@/components/ui/Field';
import { Badge } from '@/components/ui/Badge';
import { Spinner } from '@/components/ui/Spinner';
import type { Coupon } from '@/types/models';

type Values = z.infer<typeof couponSchema>;

const DEFAULTS: Values = {
  code: '',
  type: 'percent',
  value: 10,
  min_purchase: 0,
  max_discount: 0,
  usage_limit: 0,
  expires_at: '',
  active: true,
};

export default function AdminCouponsPage() {
  const coupons = useAdminCoupons();
  const queryClient = useQueryClient();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Coupon | null>(null);

  const form = useForm<Values>({ resolver: zodResolver(couponSchema), defaultValues: DEFAULTS });

  const open = (coupon: Coupon | null) => {
    setEditing(coupon);
    form.reset(
      coupon
        ? {
            code: coupon.code,
            type: coupon.type,
            value: coupon.type === 'fixed' ? koboToNaira(coupon.value) : coupon.value,
            min_purchase: koboToNaira(coupon.min_purchase),
            max_discount: koboToNaira(coupon.max_discount),
            usage_limit: coupon.usage_limit,
            expires_at: coupon.expires_at ? coupon.expires_at.slice(0, 10) : '',
            active: coupon.active,
          }
        : DEFAULTS,
    );
    setFormOpen(true);
  };

  const save = useMutation({
    mutationFn: (values: Values) => {
      const payload: Partial<Coupon> = {
        code: values.code.toUpperCase(),
        type: values.type,
        value: values.type === 'fixed' ? nairaToKobo(values.value) : Math.round(values.value),
        min_purchase: nairaToKobo(values.min_purchase),
        max_discount: nairaToKobo(values.max_discount),
        usage_limit: Math.round(values.usage_limit),
        active: values.active,
        expires_at: values.expires_at || '',
      };
      return editing ? adminService.updateCoupon(editing.id, payload) : adminService.createCoupon(payload);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin', 'coupons'] });
      toast.success(editing ? 'Coupon updated.' : 'Coupon created.');
      setFormOpen(false);
      setEditing(null);
    },
    onError: (error) => toast.error(errorMessage(error, 'We could not save this coupon.')),
  });

  const toggle = useMutation({
    mutationFn: (coupon: Coupon) => adminService.updateCoupon(coupon.id, { active: !coupon.active }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin', 'coupons'] });
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const remove = useMutation({
    mutationFn: (id: string) => adminService.deleteCoupon(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin', 'coupons'] });
      toast.success('Coupon deleted.');
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  return (
    <>
      <AdminPageHeader
        eyebrow="Marketing"
        title="Discount codes"
        description="Coupons are validated on the server during checkout. Percentage values are whole numbers; fixed values are in Naira."
        action={
          <Button size="sm" onClick={() => open(null)}>
            <Plus className="size-3.5" /> New coupon
          </Button>
        }
      />

      <Panel>
        {coupons.isLoading ? (
          <Spinner />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px]">
              <thead>
                <tr>
                  <Th>Code</Th>
                  <Th>Discount</Th>
                  <Th>Minimum</Th>
                  <Th>Used</Th>
                  <Th>Expires</Th>
                  <Th>Status</Th>
                  <Th className="text-right">Actions</Th>
                </tr>
              </thead>
              <tbody>
                {coupons.data?.map((coupon) => (
                  <tr key={coupon.id}>
                    <Td className="font-medium tracking-[0.06em]">{coupon.code}</Td>
                    <Td>
                      {coupon.type === 'percent' ? `${coupon.value}%` : formatMoney(coupon.value)}
                      {coupon.max_discount ? (
                        <span className="ml-1 text-[10px] text-muted">max {formatMoney(coupon.max_discount)}</span>
                      ) : null}
                    </Td>
                    <Td>{coupon.min_purchase ? formatMoney(coupon.min_purchase) : '—'}</Td>
                    <Td className="tabular-nums">
                      {coupon.used_count}
                      {coupon.usage_limit ? ` / ${coupon.usage_limit}` : ''}
                    </Td>
                    <Td className="text-xs text-muted">{coupon.expires_at ? formatDate(coupon.expires_at) : 'Never'}</Td>
                    <Td>
                      <Badge tone={coupon.active ? 'success' : 'neutral'}>
                        {coupon.active ? 'Active' : 'Inactive'}
                      </Badge>
                    </Td>
                    <Td>
                      <div className="flex items-center justify-end gap-3">
                        <button
                          type="button"
                          onClick={() => toggle.mutate(coupon)}
                          className="text-[10px] uppercase tracking-[0.12em] underline underline-offset-4"
                        >
                          {coupon.active ? 'Disable' : 'Enable'}
                        </button>
                        <button type="button" onClick={() => open(coupon)} className="text-[10px] uppercase tracking-[0.12em] underline underline-offset-4">
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm(`Delete coupon ${coupon.code}?`)) remove.mutate(coupon.id);
                          }}
                          className="text-muted hover:text-danger"
                          aria-label="Delete coupon"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>
                    </Td>
                  </tr>
                ))}
                {!coupons.data?.length ? (
                  <tr>
                    <Td className="text-muted">No coupons yet.</Td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      {formOpen ? (
        <div className="fixed inset-0 z-[80] flex items-start justify-center overflow-y-auto bg-ink/40 p-4 sm:items-center" role="dialog" aria-modal="true" aria-label="Coupon form">
          <div className="w-full max-w-lg border border-line bg-bone p-6">
            <div className="mb-5 flex items-center justify-between border-b border-line pb-3">
              <h2 className="font-display text-2xl">{editing ? 'Edit coupon' : 'New coupon'}</h2>
              <button type="button" onClick={() => setFormOpen(false)} className="text-[10px] uppercase tracking-[0.14em] text-muted">
                Close
              </button>
            </div>
            <form onSubmit={form.handleSubmit((values) => save.mutate(values))} className="grid gap-4 sm:grid-cols-2" noValidate>
              <Input label="Code" {...form.register('code')} error={form.formState.errors.code?.message} required />
              <Select label="Type" {...form.register('type')} error={form.formState.errors.type?.message}>
                <option value="percent">Percentage</option>
                <option value="fixed">Fixed amount</option>
              </Select>
              <Input
                label={form.watch('type') === 'percent' ? 'Percent off' : 'Amount off (₦)'}
                type="number"
                step="0.01"
                {...form.register('value', { valueAsNumber: true })}
                error={form.formState.errors.value?.message}
                required
              />
              <Input label="Minimum purchase (₦)" type="number" {...form.register('min_purchase', { valueAsNumber: true })} error={form.formState.errors.min_purchase?.message} />
              <Input label="Maximum discount (₦)" type="number" {...form.register('max_discount', { valueAsNumber: true })} error={form.formState.errors.max_discount?.message} hint="0 means no cap." />
              <Input label="Usage limit" type="number" {...form.register('usage_limit', { valueAsNumber: true })} error={form.formState.errors.usage_limit?.message} hint="0 means unlimited." />
              <Input label="Expires" type="date" {...form.register('expires_at')} error={form.formState.errors.expires_at?.message} />
              <label className="mt-7 flex items-center gap-2 text-sm">
                <input type="checkbox" className="size-3.5 accent-ink" {...form.register('active')} /> Active
              </label>
              <div className="flex gap-3 pt-2 sm:col-span-2">
                <Button type="submit" loading={save.isPending}>
                  Save coupon
                </Button>
                <Button type="button" variant="secondary" onClick={() => setFormOpen(false)}>
                  Cancel
                </Button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </>
  );
}
