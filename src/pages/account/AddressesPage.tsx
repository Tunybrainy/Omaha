import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus, Trash2 } from 'lucide-react';
import { useAddresses, useDeleteAddress, useSaveAddress } from '@/features/account/queries';
import { addressSchema } from '@/lib/validations';
import { NIGERIAN_STATES } from '@/lib/constants';
import { addressService } from '@/services/addressService';
import { Input, Select, Textarea } from '@/components/ui/Field';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Spinner';
import type { Address } from '@/types/models';

type Values = z.infer<typeof addressSchema>;

export default function AddressesPage() {
  const addresses = useAddresses();
  const saveAddress = useSaveAddress();
  const deleteAddress = useDeleteAddress();
  const [editing, setEditing] = useState<Address | null>(null);
  const [formOpen, setFormOpen] = useState(false);

  const form = useForm<Values>({
    resolver: zodResolver(addressSchema),
    defaultValues: {
      recipient_name: '',
      phone: '',
      address: '',
      city: '',
      state: '',
      country: 'Nigeria',
      postal_code: '',
      instructions: '',
      is_default: false,
    },
  });

  useEffect(() => {
    if (!editing) {
      form.reset({
        recipient_name: '',
        phone: '',
        address: '',
        city: '',
        state: '',
        country: 'Nigeria',
        postal_code: '',
        instructions: '',
        is_default: false,
      });
      return;
    }
    form.reset({
      recipient_name: editing.recipient_name,
      phone: editing.phone,
      address: editing.address,
      city: editing.city,
      state: editing.state,
      country: editing.country || 'Nigeria',
      postal_code: editing.postal_code || '',
      instructions: editing.instructions || '',
      is_default: editing.is_default,
    });
  }, [editing, form]);

  const onSubmit = async (values: Values) => {
    const saved = await saveAddress.mutateAsync({ id: editing?.id, input: values });
    if (values.is_default) {
      const others = (addresses.data ?? []).filter((address) => address.id !== saved.id && address.is_default);
      await Promise.all(others.map((address) => addressService.update(address.id, { is_default: false })));
      void addresses.refetch();
    }
    setFormOpen(false);
    setEditing(null);
  };

  const startCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-line pb-4">
        <div>
          <h2 className="font-display text-2xl">Saved addresses</h2>
          <p className="mt-1 text-sm text-muted">Used to speed up checkout. Your default is filled automatically.</p>
        </div>
        <Button variant="secondary" size="sm" onClick={startCreate}>
          <Plus className="size-3.5" /> Add address
        </Button>
      </div>

      {addresses.isLoading ? (
        <div className="mt-6">
          <Spinner />
        </div>
      ) : addresses.data?.length ? (
        <ul className="mt-6 grid gap-4 sm:grid-cols-2">
          {addresses.data.map((address) => (
            <li key={address.id} className="border border-line bg-paper p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm">{address.recipient_name}</p>
                  <p className="mt-1 text-sm text-muted">{address.address}</p>
                  <p className="text-sm text-muted">
                    {address.city}, {address.state} {address.postal_code}
                  </p>
                  <p className="text-sm text-muted">{address.country}</p>
                  <p className="mt-2 text-xs text-muted">{address.phone}</p>
                </div>
                {address.is_default ? (
                  <span className="border border-line px-2 py-0.5 text-[9px] uppercase tracking-[0.12em] text-muted">
                    Default
                  </span>
                ) : null}
              </div>
              {address.instructions ? <p className="mt-3 text-xs text-muted">“{address.instructions}”</p> : null}
              <div className="mt-4 flex items-center gap-4">
                <button
                  type="button"
                  onClick={() => {
                    setEditing(address);
                    setFormOpen(true);
                  }}
                  className="text-[10px] uppercase tracking-[0.14em] underline underline-offset-4"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm('Remove this address?')) deleteAddress.mutate(address.id);
                  }}
                  className="inline-flex items-center gap-1 text-[10px] uppercase tracking-[0.14em] text-muted hover:text-danger"
                >
                  <Trash2 className="size-3" /> Remove
                </button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-6 text-sm text-muted">No addresses saved yet.</p>
      )}

      {formOpen ? (
        <div className="fixed inset-0 z-[80] flex items-start justify-center overflow-y-auto bg-ink/40 p-4 sm:items-center" role="dialog" aria-modal="true" aria-label="Address form">
          <div className="w-full max-w-xl border border-line bg-bone p-6">
            <div className="mb-5 flex items-center justify-between border-b border-line pb-3">
              <h3 className="font-display text-2xl">{editing ? 'Edit address' : 'New address'}</h3>
              <button
                type="button"
                onClick={() => {
                  setFormOpen(false);
                  setEditing(null);
                }}
                className="text-[10px] uppercase tracking-[0.14em] text-muted hover:text-ink"
              >
                Close
              </button>
            </div>
            <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4 sm:grid-cols-2" noValidate>
              <Input label="Recipient name" {...form.register('recipient_name')} error={form.formState.errors.recipient_name?.message} required />
              <Input label="Phone" type="tel" {...form.register('phone')} error={form.formState.errors.phone?.message} required />
              <Input label="Street address" wrapperClassName="sm:col-span-2" {...form.register('address')} error={form.formState.errors.address?.message} required />
              <Input label="City" {...form.register('city')} error={form.formState.errors.city?.message} required />
              <Select label="State" {...form.register('state')} error={form.formState.errors.state?.message} required>
                <option value="">Select a state</option>
                {NIGERIAN_STATES.map((state) => (
                  <option key={state} value={state}>
                    {state}
                  </option>
                ))}
              </Select>
              <Input label="Country" {...form.register('country')} error={form.formState.errors.country?.message} required />
              <Input label="Postal code" {...form.register('postal_code')} error={form.formState.errors.postal_code?.message} />
              <Textarea label="Delivery instructions" wrapperClassName="sm:col-span-2" {...form.register('instructions')} error={form.formState.errors.instructions?.message} />
              <label className="flex items-center gap-2 text-sm sm:col-span-2">
                <input type="checkbox" className="size-3.5 accent-ink" {...form.register('is_default')} />
                Set as default address
              </label>
              <div className="flex gap-3 sm:col-span-2">
                <Button type="submit" loading={saveAddress.isPending}>
                  Save address
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => {
                    setFormOpen(false);
                    setEditing(null);
                  }}
                >
                  Cancel
                </Button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
