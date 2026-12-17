import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { usePageMeta } from '@/hooks/usePageMeta';
import { orderService } from '@/services/orderService';
import { errorMessage } from '@/lib/errors';
import { Spinner } from '@/components/ui/Spinner';
import { Button, buttonClass } from '@/components/ui/Button';

export default function CheckoutCallbackPage() {
  usePageMeta({ title: 'Confirming payment' });
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const reference =
    params.get('paymentReference') || params.get('reference') || params.get('trxref') || '';
  const [state, setState] = useState<'verifying' | 'failed'>(reference ? 'verifying' : 'failed');
  const [message, setMessage] = useState(
    reference ? '' : 'This page is missing its payment reference.',
  );
  const started = useRef(false);

  useEffect(() => {
    if (!reference || started.current) return;
    started.current = true;

    orderService
      .verifyPayment(reference)
      .then((result) => {
        try {
          sessionStorage.setItem(
            'omaha.last-order',
            JSON.stringify({ number: result.order.order_number, email: result.order.customer_email }),
          );
        } catch {
          /* storage unavailable */
        }
        navigate(
          `/order-confirmation?number=${encodeURIComponent(result.order.order_number)}&email=${encodeURIComponent(result.order.customer_email)}`,
          { replace: true },
        );
      })
      .catch((error: unknown) => {
        setState('failed');
        setMessage(
          errorMessage(error, 'We could not confirm this payment. If you were charged, please contact us.'),
        );
      });
  }, [reference, navigate]);

  return (
    <div className="container-page flex min-h-[60vh] items-center justify-center py-16">
      <div className="max-w-md text-center">
        {state === 'verifying' ? (
          <>
            <div className="mb-6 flex justify-center">
              <Spinner label="Verifying payment" />
            </div>
            <h1 className="text-h1">Confirming your payment</h1>
            <p className="mt-4 text-sm leading-relaxed text-muted">
              Please keep this page open while we verify the transaction with Monnify. This only takes a
              moment.
            </p>
          </>
        ) : (
          <>
            <p className="eyebrow mb-4">Payment</p>
            <h1 className="text-h1">We could not confirm it</h1>
            <p className="mt-4 text-sm leading-relaxed text-muted">{message}</p>
            <div className="mt-7 flex flex-col items-center gap-3">
              <Link to="/orders/track" className={buttonClass('primary')}>
                Look up your order
              </Link>
              <Button variant="link" onClick={() => navigate('/checkout')}>
                Return to checkout
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
