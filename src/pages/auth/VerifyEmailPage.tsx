import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { usePageMeta } from '@/hooks/usePageMeta';
import { authService } from '@/services/authService';
import { errorMessage } from '@/lib/errors';
import { Spinner } from '@/components/ui/Spinner';

export default function VerifyEmailPage() {
  usePageMeta({ title: 'Verify your email' });
  const [params] = useSearchParams();
  const token = params.get('token') ?? '';
  const [state, setState] = useState<'loading' | 'success' | 'error' | 'missing'>(
    token ? 'loading' : 'missing',
  );
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!token) return;
    let active = true;
    authService
      .confirmVerification(token)
      .then(() => {
        if (active) setState('success');
      })
      .catch((error: unknown) => {
        if (!active) return;
        setMessage(errorMessage(error, 'This verification link is invalid or has expired.'));
        setState('error');
      });
    return () => {
      active = false;
    };
  }, [token]);

  return (
    <div className="text-center">
      <p className="eyebrow mb-4">Account</p>
      <h1 className="text-h1">Verify your email</h1>

      <div className="mt-8">
        {state === 'loading' ? (
          <div className="flex justify-center">
            <Spinner label="Verifying" />
          </div>
        ) : null}
        {state === 'success' ? (
          <div>
            <p className="text-sm text-muted">Your email is verified. Thank you.</p>
            <Link to="/account" className="mt-4 inline-block text-sm underline underline-offset-4">
              Go to your account
            </Link>
          </div>
        ) : null}
        {state === 'error' ? <p className="text-sm text-danger">{message}</p> : null}
        {state === 'missing' ? (
          <p className="text-sm text-muted">
            This page needs a verification token. Open the link from your verification email.
          </p>
        ) : null}
      </div>
    </div>
  );
}
