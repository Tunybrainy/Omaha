import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { usePageMeta } from '@/hooks/usePageMeta';
import { authService } from '@/services/authService';
import { resetPasswordSchema } from '@/lib/validations';
import { errorMessage } from '@/lib/errors';
import { Input } from '@/components/ui/Field';
import { Button } from '@/components/ui/Button';

type Values = z.infer<typeof resetPasswordSchema>;

export default function ResetPasswordPage() {
  usePageMeta({ title: 'Choose a new password' });
  const [params] = useSearchParams();
  const token = params.get('token') ?? '';
  const navigate = useNavigate();
  const [error, setError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: '', confirmPassword: '' },
  });

  const onSubmit = async (values: Values) => {
    setError('');
    if (!token) {
      setError('This reset link is missing its token. Please request a new link.');
      return;
    }
    try {
      await authService.confirmPasswordReset(token, values.password);
      navigate('/login', { replace: true });
    } catch (err) {
      setError(errorMessage(err, 'We could not reset your password. Request a new link and try again.'));
    }
  };

  return (
    <div>
      <p className="eyebrow mb-4">Password</p>
      <h1 className="text-h1">Choose a new password</h1>

      <form onSubmit={handleSubmit(onSubmit)} className="mt-8 space-y-5" noValidate>
        <Input
          label="New password"
          type="password"
          autoComplete="new-password"
          {...register('password')}
          error={errors.password?.message}
          required
        />
        <Input
          label="Confirm new password"
          type="password"
          autoComplete="new-password"
          {...register('confirmPassword')}
          error={errors.confirmPassword?.message}
          required
        />
        {error ? (
          <p className="border border-danger/30 bg-danger/5 p-3 text-sm text-danger" role="alert">
            {error}
          </p>
        ) : null}
        <Button type="submit" className="w-full" size="lg" loading={isSubmitting}>
          Set new password
        </Button>
      </form>

      <p className="mt-6 text-sm text-muted">
        <Link to="/login" className="text-ink underline underline-offset-4">
          Back to sign in
        </Link>
      </p>
    </div>
  );
}
