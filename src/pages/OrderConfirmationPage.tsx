import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Clock } from 'lucide-react';
import { usePageMeta } from '@/hooks/usePageMeta';
import { useOrderLookup } from '@/features/orders/queries';
import { PageLoader } from '@/components/ui/Spinner';
import { EmptyState } from '@/components/ui/States';
import { OrderDetailsCard } from '@/components/orders/OrderDetailsCard';
import { buttonClass } from '@/components/ui/Button';
import { toast } from '@/stores/toast';
import { orderService } from '@/services/orderService';
import { errorMessage } from '@/lib/errors';
import { Button } from '@/components/ui/Button';

export default function OrderConfirmationPage() {
  usePageMeta({ title: 'Order confirmation' });
  const [params] = useSearchParams();
  const stored = (() => {
    try {
      return JSON.parse(sessionStorage.getItem('omaha.last-order') || 'null') as {
        number: string;
        email: string;
      } | null;
    } catch {
      return null;
    }
  })();

  const number = params.get('number') || stored?.number || '';
  const email = params.get('email') || stored?.email || '';
  const lookup = useOrderLookup(number || undefined, email || undefined);
  const [retrying, setRetrying] = useState(false);

  useEffect(() => {
    if (lookup.data?.order.payment_status === 'paid') {
      try {
        sessionStorage.removeItem('omaha.last-order');
      } catch {
        /* storage unavailable */
      }
    }
  }, [lookup.data]);

  if (!number || !email) {
    return (
      <div className="container-page py-16">
        <EmptyState
          title="No order to show"
          description="Open the confirmation link from your receipt, or look up an order with your order number and email."
          action={
            <Link to="/orders/track" className={buttonClass('primary')}>
              Track an order
            </Link>
          }
        />
      </div>
    );
  }

  if (lookup.isLoading) return <PageLoader label="Loading your order" />;

  if (!lookup.data) {
    return (
      <div className="container-page py-16">
        <EmptyState
          title="We could not find that order"
          description="Check the order number and email address, or contact us and we will help."
          action={
            <Link to="/orders/track" className={buttonClass('primary')}>
              Try again
            </Link>
          }
        />
      </div>
    );
  }

  const { order, items } = lookup.data;
  const paid = order.payment_status === 'paid';

  const onRetry = async () => {
    setRetrying(true);
    try {
      const payment = await orderService.retryPayment(order.order_number, order.customer_email);
      if (payment.authorizationUrl) {
        window.location.assign(payment.authorizationUrl);
        return;
      }
      toast.error('Payment could not be started. Please contact us to complete this order.');
    } catch (error) {
      toast.error(errorMessage(error, 'Payment could not be started.'));
    } finally {
      setRetrying(false);
    }
  };

  return (
    <div className="container-page py-10 lg:py-14">
      <div className="mb-10 flex flex-col items-start gap-4 border-b border-line pb-8 sm:flex-row sm:items-center">
        <div className={paid ? 'text-success' : 'text-warning'}>
          {paid ? <CheckCircle2 className="size-9" strokeWidth={1.3} /> : <Clock className="size-9" strokeWidth={1.3} />}
        </div>
        <div>
          <p className="eyebrow mb-2">{paid ? 'Payment confirmed' : 'Awaiting payment'}</p>
          <h1 className="text-h1">Thank you, {order.customer_name.split(' ')[0]}.</h1>
          <p className="mt-2 max-w-xl text-sm text-muted">
            {paid
              ? 'Your order is confirmed. We will email you when it leaves the atelier.'
              : 'Your order is saved, but payment has not been confirmed yet. Complete payment to secure your pieces.'}
          </p>
        </div>
        {!paid ? (
          <Button className="sm:ml-auto" onClick={onRetry} loading={retrying}>
            Complete payment
          </Button>
        ) : null}
      </div>

      <OrderDetailsCard order={order} items={items} />

      <div className="mt-10 flex flex-wrap gap-3 border-t border-line pt-8">
        <Link to="/shop" className={buttonClass('primary')}>
          Continue shopping
        </Link>
        {email ? (
          <Link to={`/orders/track?number=${encodeURIComponent(order.order_number)}&email=${encodeURIComponent(email)}`} className={buttonClass('secondary')}>
            Track this order
          </Link>
        ) : null}
      </div>
    </div>
  );
}
