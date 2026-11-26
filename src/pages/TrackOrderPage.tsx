import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { usePageMeta } from '@/hooks/usePageMeta';
import { PageHeader } from '@/components/layout/PageHeader';
import { Input } from '@/components/ui/Field';
import { Button } from '@/components/ui/Button';
import { orderService } from '@/services/orderService';
import { trackOrderSchema } from '@/lib/validations';
import { errorMessage } from '@/lib/errors';
import { OrderDetailsCard } from '@/components/orders/OrderDetailsCard';
import type { Order, OrderItem } from '@/types/models';

type Values = z.infer<typeof trackOrderSchema>;

export default function TrackOrderPage() {
  usePageMeta({ title: 'Track an order' });
  const [result, setResult] = useState<{ order: Order; items: OrderItem[] } | null>(null);
  const [error, setError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(trackOrderSchema),
    defaultValues: { orderNumber: '', email: '' },
  });

  const onSubmit = async (values: Values) => {
    setError('');
    setResult(null);
    try {
      const order = await orderService.lookup(values.orderNumber.trim(), values.email.trim());
      setResult(order);
    } catch (err) {
      setError(errorMessage(err, 'We could not find an order with those details.'));
    }
  };

  return (
    <>
      <PageHeader
        eyebrow="Orders"
        title="Track an order"
        description="Enter the order number from your receipt and the email used at checkout."
      />
      <div className="container-page py-10 lg:py-14">
        <form onSubmit={handleSubmit(onSubmit)} className="grid max-w-2xl gap-5 sm:grid-cols-[1fr_1fr_auto] sm:items-end" noValidate>
          <Input label="Order number" placeholder="OMH-…" {...register('orderNumber')} error={errors.orderNumber?.message} required />
          <Input label="Email" type="email" {...register('email')} error={errors.email?.message} required />
          <Button type="submit" loading={isSubmitting} className="h-11">
            Look up
          </Button>
        </form>

        {error ? (
          <p className="mt-6 max-w-2xl border border-danger/30 bg-danger/5 p-4 text-sm text-danger" role="alert">
            {error}
          </p>
        ) : null}

        {result ? (
          <div className="mt-10 border-t border-line pt-10">
            <OrderDetailsCard order={result.order} items={result.items} />
          </div>
        ) : null}
      </div>
    </>
  );
}
