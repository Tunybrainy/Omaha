import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Lock, Tag } from 'lucide-react';
import { usePageMeta } from '@/hooks/usePageMeta';
import { useCartQuote } from '@/features/checkout/useQuote';
import { useAddresses } from '@/features/account/queries';
import { useAuthStore } from '@/stores/auth';
import { cartSubtotal, useCartStore } from '@/stores/cart';
import { orderService } from '@/services/orderService';
import { checkoutSchema } from '@/lib/validations';
import { NIGERIAN_STATES } from '@/lib/constants';
import { formatMoney } from '@/lib/money';
import { errorMessage } from '@/lib/errors';
import { Input, Select, Textarea } from '@/components/ui/Field';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/States';
import { Spinner } from '@/components/ui/Spinner';
import { toast } from '@/stores/toast';

type Values = z.infer<typeof checkoutSchema>;

export default function CheckoutPage() {
  usePageMeta({ title: 'Checkout' });
  const items = useCartStore((state) => state.items);
  const clearCart = useCartStore((state) => state.clear);
  const user = useAuthStore((state) => state.user);
  const addresses = useAddresses();
  const navigate = useNavigate();

  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const quote = useCartQuote(items, appliedCoupon);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<Values>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      name: user?.name ?? '',
      email: user?.email ?? '',
      phone: user?.phone ?? '',
      address: '',
      city: '',
      state: '',
      country: 'Nigeria',
      postal_code: '',
      instructions: '',
      notes: '',
      couponCode: '',
    },
  });

  useEffect(() => {
    const saved = addresses.data?.find((address) => address.is_default) ?? addresses.data?.[0];
    if (!saved) return;
    setValue('name', saved.recipient_name || user?.name || '');
    setValue('phone', saved.phone || user?.phone || '');
    setValue('address', saved.address);
    setValue('city', saved.city);
    setValue('state', saved.state);
    setValue('country', saved.country || 'Nigeria');
    setValue('postal_code', saved.postal_code || '');
    setValue('instructions', saved.instructions || '');
  }, [addresses.data, setValue, user?.name, user?.phone]);

  const couponMessage =
    appliedCoupon && quote.isFetched && !quote.data?.coupon
      ? 'That code is not valid for this order.'
      : '';

  const pricing = quote.data?.pricing;
  const localSubtotal = useMemo(() => cartSubtotal(items), [items]);

  if (!items.length) {
    return (
      <div className="container-page py-16">
        <EmptyState
          title="There is nothing to check out"
          description="Your bag is empty. Add a piece and come back."
          action={
            <Link to="/shop" className="text-[11px] uppercase tracking-[0.16em] underline underline-offset-4">
              Shop the collection
            </Link>
          }
        />
      </div>
    );
  }

  const onSubmit = async (values: Values) => {
    setFormError('');
    setSubmitting(true);
    try {
      const result = await orderService.checkout({
        items: items.map((item) => ({
          productId: item.productId,
          variantId: item.variantId,
          quantity: item.quantity,
        })),
        customer: { name: values.name, email: values.email, phone: values.phone },
        address: {
          recipient_name: values.name,
          phone: values.phone,
          address: values.address,
          city: values.city,
          state: values.state,
          country: values.country,
          postal_code: values.postal_code,
          instructions: values.instructions,
        },
        couponCode: appliedCoupon || undefined,
        notes: values.notes,
      });

      clearCart();
      try {
        sessionStorage.setItem(
          'omaha.last-order',
          JSON.stringify({ number: result.order.order_number, email: result.order.customer_email }),
        );
      } catch {
        /* storage unavailable */
      }

      if (result.payment?.authorizationUrl) {
        window.location.assign(result.payment.authorizationUrl);
        return;
      }

      toast.error(result.paymentError || 'Payment could not be started. Your order is saved.');
      navigate(
        `/order-confirmation?number=${encodeURIComponent(result.order.order_number)}&email=${encodeURIComponent(result.order.customer_email)}`,
      );
    } catch (error) {
      setFormError(errorMessage(error, 'We could not place your order. Please try again.'));
      setSubmitting(false);
    }
  };

  return (
    <div className="container-page py-10 lg:py-14">
      <div className="border-b border-line pb-6">
        <p className="eyebrow mb-3">Secure checkout</p>
        <h1 className="text-h1">Checkout</h1>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="mt-8 grid gap-10 lg:grid-cols-[1.35fr_0.85fr] lg:gap-16" noValidate>
        <div className="space-y-10">
          <section aria-labelledby="contact-heading">
            <div className="mb-5 flex items-baseline gap-3">
              <span className="font-display text-xl text-muted">01</span>
              <h2 id="contact-heading" className="font-display text-2xl">
                Contact
              </h2>
            </div>
            <div className="grid gap-5 sm:grid-cols-2">
              <Input label="Full name" autoComplete="name" {...register('name')} error={errors.name?.message} required />
              <Input label="Phone" type="tel" autoComplete="tel" {...register('phone')} error={errors.phone?.message} required />
              <Input
                label="Email"
                type="email"
                autoComplete="email"
                className="sm:col-span-2"
                {...register('email')}
                error={errors.email?.message}
                hint="Your receipt and tracking updates are sent here."
                required
              />
            </div>
            {!user ? (
              <p className="mt-3 text-xs text-muted">
                Checking out as a guest. <Link to="/login?redirect=/checkout" className="underline underline-offset-4">Sign in</Link> to use saved addresses.
              </p>
            ) : null}
          </section>

          <section aria-labelledby="delivery-heading">
            <div className="mb-5 flex items-baseline gap-3">
              <span className="font-display text-xl text-muted">02</span>
              <h2 id="delivery-heading" className="font-display text-2xl">
                Delivery
              </h2>
            </div>

            {addresses.data?.length ? (
              <div className="mb-5">
                <label htmlFor="saved-address" className="field-label">
                  Use a saved address
                </label>
                <select
                  id="saved-address"
                  className="field"
                  defaultValue=""
                  onChange={(event) => {
                    const address = addresses.data?.find((entry) => entry.id === event.target.value);
                    if (!address) return;
                    setValue('name', address.recipient_name);
                    setValue('phone', address.phone);
                    setValue('address', address.address);
                    setValue('city', address.city);
                    setValue('state', address.state);
                    setValue('country', address.country || 'Nigeria');
                    setValue('postal_code', address.postal_code || '');
                    setValue('instructions', address.instructions || '');
                  }}
                >
                  <option value="">Enter a different address</option>
                  {addresses.data.map((address) => (
                    <option key={address.id} value={address.id}>
                      {address.recipient_name} — {address.address}, {address.city}
                    </option>
                  ))}
                </select>
              </div>
            ) : null}

            <div className="grid gap-5 sm:grid-cols-2">
              <Input
                label="Street address"
                autoComplete="street-address"
                wrapperClassName="sm:col-span-2"
                {...register('address')}
                error={errors.address?.message}
                required
              />
              <Input label="City" autoComplete="address-level2" {...register('city')} error={errors.city?.message} required />
              <Select label="State" {...register('state')} error={errors.state?.message} required>
                <option value="">Select a state</option>
                {NIGERIAN_STATES.map((state) => (
                  <option key={state} value={state}>
                    {state}
                  </option>
                ))}
              </Select>
              <Input label="Country" autoComplete="country-name" {...register('country')} error={errors.country?.message} required />
              <Input label="Postal code (optional)" autoComplete="postal-code" {...register('postal_code')} error={errors.postal_code?.message} />
              <Textarea
                label="Delivery instructions (optional)"
                wrapperClassName="sm:col-span-2"
                {...register('instructions')}
                error={errors.instructions?.message}
              />
              <Textarea
                label="Order notes (optional)"
                wrapperClassName="sm:col-span-2"
                {...register('notes')}
                error={errors.notes?.message}
              />
            </div>
          </section>

          <section aria-labelledby="payment-heading">
            <div className="mb-5 flex items-baseline gap-3">
              <span className="font-display text-xl text-muted">03</span>
              <h2 id="payment-heading" className="font-display text-2xl">
                Payment
              </h2>
            </div>
            <div className="border border-line bg-paper p-5">
              <div className="flex items-start gap-3">
                <Lock className="mt-0.5 size-4 text-muted" strokeWidth={1.4} />
                <div>
                  <p className="text-sm">Card payment via Paystack</p>
                  <p className="mt-1 text-xs leading-relaxed text-muted">
                    You will be redirected to Paystack to complete payment. Your order is only marked as
                    paid after we verify the transaction with Paystack on our server.
                  </p>
                  {!import.meta.env.VITE_PAYSTACK_PUBLIC_KEY ? (
                    <p className="mt-3 border-l-2 border-warning pl-3 text-xs text-warning">
                      Paystack public key is not configured. In local development the server may be running
                      in test mode.
                    </p>
                  ) : null}
                </div>
              </div>
            </div>
          </section>

          {formError ? (
            <p className="border border-danger/30 bg-danger/5 p-4 text-sm text-danger" role="alert">
              {formError}
            </p>
          ) : null}
        </div>

        <aside className="lg:sticky lg:top-28 lg:self-start">
          <div className="border border-line bg-paper p-6">
            <h2 className="font-display text-2xl">Your order</h2>
            <ul className="mt-4 space-y-3 border-b border-line pb-4">
              {items.map((item) => (
                <li key={`${item.productId}-${item.variantId ?? 'default'}`} className="flex justify-between gap-3 text-sm">
                  <div className="min-w-0">
                    <p className="truncate">{item.snapshot.name}</p>
                    <p className="text-xs text-muted">
                      {item.snapshot.variantLabel ? `${item.snapshot.variantLabel} · ` : ''}Qty {item.quantity}
                    </p>
                  </div>
                  <span className="shrink-0 tabular-nums">
                    {formatMoney(item.snapshot.unitPrice * item.quantity)}
                  </span>
                </li>
              ))}
            </ul>

            <div className="mt-4">
              <label htmlFor="coupon" className="field-label">
                Discount code
              </label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Tag className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted" />
                  <input
                    id="coupon"
                    value={couponInput}
                    onChange={(event) => setCouponInput(event.target.value.toUpperCase())}
                    placeholder="WELCOME10"
                    className="field h-11 pl-9 text-sm uppercase"
                  />
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  className="px-4"
                  onClick={() => setAppliedCoupon(couponInput.trim())}
                >
                  Apply
                </Button>
              </div>
              {couponMessage ? <p className="mt-2 text-xs text-danger">{couponMessage}</p> : null}
              {quote.data?.coupon ? (
                <p className="mt-2 text-xs text-success">
                  {quote.data.coupon.code} applied — {quote.data.coupon.description}
                </p>
              ) : null}
            </div>

            <div className="mt-5 border-t border-line pt-4">
              {quote.isLoading ? (
                <Spinner label="Calculating totals" />
              ) : quote.isError ? (
                <p className="text-xs text-danger">
                  We could not confirm your totals. Adjust your bag or try again.
                </p>
              ) : pricing ? (
                <dl className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <dt className="text-muted">Subtotal</dt>
                    <dd className="tabular-nums">{formatMoney(pricing.subtotal)}</dd>
                  </div>
                  {pricing.discount ? (
                    <div className="flex justify-between text-accent">
                      <dt>Discount</dt>
                      <dd className="tabular-nums">−{formatMoney(pricing.discount)}</dd>
                    </div>
                  ) : null}
                  <div className="flex justify-between">
                    <dt className="text-muted">Shipping</dt>
                    <dd className="tabular-nums">
                      {pricing.shippingFee === 0 ? 'Complimentary' : formatMoney(pricing.shippingFee)}
                    </dd>
                  </div>
                  {pricing.tax ? (
                    <div className="flex justify-between">
                      <dt className="text-muted">Tax</dt>
                      <dd className="tabular-nums">{formatMoney(pricing.tax)}</dd>
                    </div>
                  ) : null}
                  <div className="flex justify-between border-t border-line pt-3 text-base">
                    <dt>Total</dt>
                    <dd className="tabular-nums">{formatMoney(pricing.total)}</dd>
                  </div>
                </dl>
              ) : (
                <p className="text-sm text-muted">Subtotal {formatMoney(localSubtotal)}</p>
              )}
            </div>

            <Button type="submit" size="lg" className="mt-5 w-full" loading={submitting} disabled={quote.isError}>
              Pay {pricing ? formatMoney(pricing.total) : ''}
            </Button>
            <p className="mt-3 text-center text-[11px] text-muted">
              Prices and stock are recalculated on our server before payment.
            </p>
          </div>
        </aside>
      </form>
    </div>
  );
}
