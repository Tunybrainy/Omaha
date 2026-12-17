import { useEffect } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAdminSettings } from '@/features/admin/queries';
import { adminService } from '@/services/adminService';
import { settingsSchema } from '@/lib/validations';
import { koboToNaira, nairaToKobo, formatMoney } from '@/lib/money';
import { errorMessage } from '@/lib/errors';
import { toast } from '@/stores/toast';
import { AdminPageHeader, Panel } from '@/components/admin/AdminUI';
import { Input, Textarea } from '@/components/ui/Field';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Spinner';

type Values = z.infer<typeof settingsSchema>;

export default function AdminSettingsPage() {
  const settings = useAdminSettings();
  const queryClient = useQueryClient();

  const form = useForm<Values>({
    resolver: zodResolver(settingsSchema),
    defaultValues: {
      announcement: '',
      shipping_fee: 0,
      free_shipping_threshold: 0,
      tax_rate: 0,
      low_stock_threshold: 4,
      support_email: '',
      monnify_enabled: true,
    },
  });

  useEffect(() => {
    if (!settings.data) return;
    const record = settings.data;
    form.reset({
      announcement: record.announcement || '',
      shipping_fee: koboToNaira(record.shipping_fee),
      free_shipping_threshold: koboToNaira(record.free_shipping_threshold),
      tax_rate: record.tax_rate,
      low_stock_threshold: record.low_stock_threshold,
      support_email: record.support_email || '',
      monnify_enabled: record.monnify_enabled,
    });
  }, [settings.data, form]);

  const save = useMutation({
    mutationFn: (values: Values) => {
      if (!settings.data) throw new Error('Settings record is missing. Run the seed script.');
      return adminService.updateSettings(settings.data.id, {
        announcement: values.announcement,
        shipping_fee: nairaToKobo(values.shipping_fee),
        free_shipping_threshold: nairaToKobo(values.free_shipping_threshold),
        tax_rate: values.tax_rate,
        low_stock_threshold: Math.round(values.low_stock_threshold),
        support_email: values.support_email,
        monnify_enabled: values.monnify_enabled,
      });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin', 'stats', 'settings'] });
      void queryClient.invalidateQueries({ queryKey: ['settings'] });
      toast.success('Store settings saved.');
    },
    onError: (error) => toast.error(errorMessage(error, 'We could not save settings.')),
  });

  if (settings.isLoading) return <Spinner label="Loading settings" />;

  const previewShipping = form.watch('shipping_fee');
  const previewThreshold = form.watch('free_shipping_threshold');

  return (
    <>
      <AdminPageHeader
        eyebrow="Configuration"
        title="Store settings"
        description="Brand identity (name, colours, contact details) lives in src/config/brand.ts. These are the operational values the storefront and checkout use."
      />

      <form onSubmit={form.handleSubmit((values) => save.mutate(values))} className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]" noValidate>
        <div className="space-y-6">
          <Panel title="Storefront">
            <Textarea
              label="Announcement bar"
              {...form.register('announcement')}
              error={form.formState.errors.announcement?.message}
              hint="Shown above the header on every storefront page."
            />
            <div className="mt-4">
              <Input
                label="Support email"
                type="email"
                {...form.register('support_email')}
                error={form.formState.errors.support_email?.message}
              />
            </div>
          </Panel>

          <Panel title="Shipping & tax">
            <div className="grid gap-5 sm:grid-cols-2">
              <Input
                label="Standard shipping fee (₦)"
                type="number"
                step="0.01"
                {...form.register('shipping_fee', { valueAsNumber: true })}
                error={form.formState.errors.shipping_fee?.message}
              />
              <Input
                label="Free shipping threshold (₦)"
                type="number"
                step="0.01"
                {...form.register('free_shipping_threshold', { valueAsNumber: true })}
                error={form.formState.errors.free_shipping_threshold?.message}
                hint="Orders at or above this subtotal ship free."
              />
              <Input
                label="Tax rate (fraction)"
                type="number"
                step="0.001"
                {...form.register('tax_rate', { valueAsNumber: true })}
                error={form.formState.errors.tax_rate?.message}
                hint="e.g. 0.075 for 7.5%. Applied to subtotal after discounts."
              />
              <Input
                label="Low stock threshold"
                type="number"
                {...form.register('low_stock_threshold', { valueAsNumber: true })}
                error={form.formState.errors.low_stock_threshold?.message}
              />
            </div>
            <p className="mt-4 text-xs text-muted">
              Shipping preview: {formatMoney(nairaToKobo(Number(previewShipping) || 0))} standard, free over{' '}
              {formatMoney(nairaToKobo(Number(previewThreshold) || 0))}.
            </p>
          </Panel>

          <Panel title="Payments">
            <label className="flex items-center gap-3 text-sm">
              <input type="checkbox" className="size-3.5 accent-ink" {...form.register('monnify_enabled')} />
              Enable Monnify payments at checkout
            </label>
            <p className="mt-3 text-xs leading-relaxed text-muted">
              Monnify keys and the contract code are configured server-side (MONNIFY_API_KEY, MONNIFY_SECRET_KEY
              and MONNIFY_CONTRACT_CODE in the PocketBase environment). Order creation still verifies prices
              and stock.
            </p>
          </Panel>

          <Button type="submit" loading={save.isPending}>
            Save settings
          </Button>
        </div>

        <div className="space-y-6">
          <Panel title="Brand">
            <p className="text-sm leading-relaxed text-muted">
              The store name, wordmark, colours, contact details and currency are defined in one file and
              applied across the storefront:
            </p>
            <code className="mt-3 block border border-line bg-bone px-3 py-2 text-xs">src/config/brand.ts</code>
            <p className="mt-3 text-xs text-muted">
              Change it there and both the storefront and this dashboard update.
            </p>
          </Panel>
          <Panel title="Security">
            <ul className="space-y-2 text-sm text-muted">
              <li>· Order totals and stock are computed server-side in PocketBase hooks.</li>
              <li>· Payments become “paid” only after server verification with Monnify.</li>
              <li>· Admin access is enforced by collection rules and hook checks.</li>
              <li>· The Monnify secret key never reaches the browser.</li>
            </ul>
          </Panel>
        </div>
      </form>
    </>
  );
}
