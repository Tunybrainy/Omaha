import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { usePageMeta } from '@/hooks/usePageMeta';
import { authService } from '@/services/authService';
import { forgotPasswordSchema } from '@/lib/validations';
import { errorMessage } from '@/lib/errors';
import { Input } from '@/components/ui/Field';
import { Button } from '@/components/ui/Button';

type Values = z.infer<typeof forgotPasswordSchema>;

export default function ForgotPasswordPage() {
  usePageMeta({ title: 'Reset your password' });
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(forgotPasswordSchema), defaultValues: { email: '' } });

  const onSubmit = async (values: Values) => {
    setError('');
    try {
      await authService.requestPasswordReset(values.email);
      setSent(true);
    } catch (err) {
      setError(
        errorMessage(
          err,
          'We could not send a reset email. Email delivery may not be configured on this store yet.',
        ),
      );
    }
  };

  return (
    <div>
      <p className="eyebrow mb-4">Password</p>
      <h1 className="text-h1">Reset your password</h1>
      <p className="mt-3 text-sm text-muted">
        Enter the email on your account and we will send a link to set a new password.
      </p>

      {sent ? (
        <div className="mt-8 border border-line bg-paper p-5 text-sm">
          <p className="text-ink">Check your inbox.</p>
          <p className="mt-2 text-muted">
            If an account exists for that email, a reset link is on its way. The link expires after one
            hour.
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="mt-8 space-y-5" noValidate>
          <Input label="Email" type="email" autoComplete="email" {...register('email')} error={errors.email?.message} required />
          {error ? (
            <p className="border border-danger/30 bg-danger/5 p-3 text-sm text-danger" role="alert">
              {error}
            </p>
          ) : null}
          <Button type="submit" className="w-full" size="lg" loading={isSubmitting}>
            Send reset link
          </Button>
        </form>
      )}

      <p className="mt-6 text-sm text-muted">
        <Link to="/login" className="text-ink underline underline-offset-4">
          Back to sign in
        </Link>
      </p>
    </div>
  );
}
