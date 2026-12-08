import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { usePageMeta } from '@/hooks/usePageMeta';
import { authService } from '@/services/authService';
import { loginSchema } from '@/lib/validations';
import { errorMessage } from '@/lib/errors';
import { Input } from '@/components/ui/Field';
import { Button } from '@/components/ui/Button';

type Values = z.infer<typeof loginSchema>;

export default function LoginPage() {
  usePageMeta({ title: 'Sign in' });
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [formError, setFormError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(loginSchema), defaultValues: { email: '', password: '' } });

  const onSubmit = async (values: Values) => {
    setFormError('');
    try {
      const user = await authService.login(values.email, values.password);
      // authService stores the session in the customer or admin slot; the
      // matching store subscription updates the UI.
      const redirect = params.get('redirect');
      navigate(redirect || (user.role === 'admin' ? '/admin' : '/account'), { replace: true });
    } catch (error) {
      setFormError(errorMessage(error, 'We could not sign you in with those details.'));
    }
  };

  return (
    <div>
      <p className="eyebrow mb-4">Welcome back</p>
      <h1 className="text-h1">Sign in</h1>
      <p className="mt-3 text-sm text-muted">
        Access your orders, saved addresses and wishlist.
      </p>

      <form onSubmit={handleSubmit(onSubmit)} className="mt-8 space-y-5" noValidate>
        <Input
          label="Email"
          type="email"
          autoComplete="email"
          {...register('email')}
          error={errors.email?.message}
          required
        />
        <div>
          <Input
            label="Password"
            type="password"
            autoComplete="current-password"
            {...register('password')}
            error={errors.password?.message}
            required
          />
          <div className="mt-2 text-right">
            <Link to="/forgot-password" className="text-xs text-muted underline underline-offset-4 hover:text-ink">
              Forgot your password?
            </Link>
          </div>
        </div>

        {formError ? (
          <p className="border border-danger/30 bg-danger/5 p-3 text-sm text-danger" role="alert">
            {formError}
          </p>
        ) : null}

        <Button type="submit" className="w-full" size="lg" loading={isSubmitting}>
          Sign in
        </Button>
      </form>

      <p className="mt-6 text-sm text-muted">
        New to {`OMAHA`}?{' '}
        <Link
          to={`/register${params.get('redirect') ? `?redirect=${encodeURIComponent(params.get('redirect') as string)}` : ''}`}
          className="text-ink underline underline-offset-4"
        >
          Create an account
        </Link>
      </p>
    </div>
  );
}
