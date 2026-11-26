import { Link } from 'react-router-dom';
import { ArrowRight, Trash2 } from 'lucide-react';
import { usePageMeta } from '@/hooks/usePageMeta';
import { useStoreSettings } from '@/features/products/queries';
import { cartLineKey, cartSubtotal, useCartStore } from '@/stores/cart';
import { formatMoney } from '@/lib/money';
import { QuantityStepper } from '@/components/ui/QuantityStepper';
import { Button, buttonClass } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/States';

export default function CartPage() {
  usePageMeta({ title: 'Your bag' });
  const items = useCartStore((state) => state.items);
  const updateQuantity = useCartStore((state) => state.updateQuantity);
  const remove = useCartStore((state) => state.remove);
  const clear = useCartStore((state) => state.clear);
  const settings = useStoreSettings();

  const subtotal = cartSubtotal(items);
  const threshold = settings.data?.free_shipping_threshold ?? 25000000;
  const shippingFee = settings.data?.shipping_fee ?? 350000;
  const shipping = items.length === 0 ? 0 : subtotal >= threshold ? 0 : shippingFee;
  const total = subtotal + shipping;
  const remaining = Math.max(0, threshold - subtotal);

  return (
    <div className="container-page py-10 lg:py-14">
      <div className="flex items-end justify-between border-b border-line pb-6">
        <div>
          <p className="eyebrow mb-3">Your selection</p>
          <h1 className="text-h1">Shopping bag</h1>
        </div>
        {items.length ? (
          <button
            type="button"
            onClick={clear}
            className="text-[10px] uppercase tracking-[0.14em] text-muted underline underline-offset-4 hover:text-ink"
          >
            Clear bag
          </button>
        ) : null}
      </div>

      {!items.length ? (
        <div className="mt-10">
          <EmptyState
            title="Your bag is empty"
            description="Start with the pieces our customers reach for most."
            action={
              <Link to="/shop" className={buttonClass('primary')}>
                Shop the collection
              </Link>
            }
          />
        </div>
      ) : (
        <div className="mt-8 grid gap-10 lg:grid-cols-[1.5fr_0.9fr] lg:gap-16">
          <div>
            {items.map((item) => {
              const key = cartLineKey(item.productId, item.variantId);
              return (
                <div key={key} className="flex gap-4 border-b border-line py-6 first:pt-0 sm:gap-6">
                  <Link to={`/product/${item.snapshot.slug}`} className="w-24 shrink-0 sm:w-28">
                    <div className="aspect-[3/4] overflow-hidden bg-line/30">
                      {item.snapshot.image ? (
                        <img
                          src={item.snapshot.image}
                          alt={item.snapshot.name}
                          className="h-full w-full object-cover"
                          loading="lazy"
                        />
                      ) : null}
                    </div>
                  </Link>
                  <div className="flex flex-1 flex-col justify-between">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <h2 className="text-sm">
                          <Link to={`/product/${item.snapshot.slug}`} className="hover:underline underline-offset-4">
                            {item.snapshot.name}
                          </Link>
                        </h2>
                        {item.snapshot.variantLabel ? (
                          <p className="mt-1 text-xs text-muted">{item.snapshot.variantLabel}</p>
                        ) : null}
                        <p className="mt-1 text-xs text-muted">
                          {formatMoney(item.snapshot.unitPrice)} each
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => remove(key)}
                        className="flex size-8 items-center justify-center text-muted transition-colors hover:text-danger"
                        aria-label={`Remove ${item.snapshot.name} from bag`}
                      >
                        <Trash2 className="size-4" strokeWidth={1.4} />
                      </button>
                    </div>
                    <div className="mt-4 flex items-end justify-between gap-4">
                      <QuantityStepper
                        value={item.quantity}
                        max={Math.max(1, item.snapshot.maxQuantity)}
                        onChange={(quantity) => updateQuantity(key, quantity)}
                        label={item.snapshot.name}
                      />
                      <p className="text-sm tabular-nums">{formatMoney(item.snapshot.unitPrice * item.quantity)}</p>
                    </div>
                  </div>
                </div>
              );
            })}
            <Link
              to="/shop"
              className="mt-6 inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.16em] text-muted hover:text-ink"
            >
              Continue shopping <ArrowRight className="size-3.5" />
            </Link>
          </div>

          <aside className="lg:sticky lg:top-28 lg:self-start">
            <div className="border border-line bg-paper p-6">
              <h2 className="font-display text-2xl">Order summary</h2>
              <dl className="mt-5 space-y-3 text-sm">
                <div className="flex justify-between">
                  <dt className="text-muted">Subtotal</dt>
                  <dd className="tabular-nums">{formatMoney(subtotal)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted">Shipping (estimate)</dt>
                  <dd className="tabular-nums">{shipping === 0 ? 'Complimentary' : formatMoney(shipping)}</dd>
                </div>
                <div className="flex justify-between border-t border-line pt-3 text-base">
                  <dt>Estimated total</dt>
                  <dd className="tabular-nums">{formatMoney(total)}</dd>
                </div>
              </dl>
              {remaining > 0 ? (
                <p className="mt-4 bg-bone p-3 text-xs text-muted">
                  Add {formatMoney(remaining)} more for complimentary delivery.
                </p>
              ) : (
                <p className="mt-4 bg-bone p-3 text-xs text-success">
                  Your order qualifies for complimentary delivery.
                </p>
              )}
              <p className="mt-4 text-[11px] leading-relaxed text-muted">
                Final pricing, stock and shipping are confirmed on our server at checkout.
              </p>
              <Link to="/checkout" className={buttonClass('primary', 'lg', 'mt-5 w-full')}>
                Proceed to checkout
              </Link>
              <Button variant="ghost" className="mt-1 w-full" onClick={clear}>
                Empty bag
              </Button>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
