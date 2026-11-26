import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { usePageMeta } from '@/hooks/usePageMeta';
import { authService } from '@/services/authService';
import { registerSchema } from '@/lib/validations';
import { errorMessage } from '@/lib/errors';
import { useAuthStore } from '@/stores/auth';
import { Input } from '@/components/ui/Field';
import { Button } from '@/components/ui/Button';

type Values = z.infer<typeof registerSchema>;

export default function RegisterPage() {
  usePageMeta({ title: 'Create an account' });
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const setUser = useAuthStore((state) => state.setUser);
  const [formError, setFormError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: '', email: '', phone: '', password: '', confirmPassword: '' },
  });

  const onSubmit = async (values: Values) => {
    setFormError('');
    try {
      const user = await authService.register({
        name: values.name,
        email: values.email,
        phone: values.phone,
        password: values.password,
      });
      setUser(user);
      navigate(params.get('redirect') || '/account', { replace: true });
    } catch (error) {
      setFormError(errorMessage(error, 'We could not create your account.'));
    }
  };

  return (
    <div>
      <p className="eyebrow mb-4">Join us</p>
      <h1 className="text-h1">Create an account</h1>
      <p className="mt-3 text-sm text-muted">
        Save your details, follow orders and keep a wishlist in one place.
      </p>

      <form onSubmit={handleSubmit(onSubmit)} className="mt-8 space-y-5" noValidate>
        <Input label="Full name" autoComplete="name" {...register('name')} error={errors.name?.message} required />
        <Input label="Email" type="email" autoComplete="email" {...register('email')} error={errors.email?.message} required />
        <Input label="Phone" type="tel" autoComplete="tel" {...register('phone')} error={errors.phone?.message} required />
        <Input
          label="Password"
          type="password"
          autoComplete="new-password"
          {...register('password')}
          error={errors.password?.message}
          hint="At least 8 characters."
          required
        />
        <Input
          label="Confirm password"
          type="password"
          autoComplete="new-password"
          {...register('confirmPassword')}
          error={errors.confirmPassword?.message}
          required
        />

        {formError ? (
          <p className="border border-danger/30 bg-danger/5 p-3 text-sm text-danger" role="alert">
            {formError}
          </p>
        ) : null}

        <Button type="submit" className="w-full" size="lg" loading={isSubmitting}>
          Create account
        </Button>
      </form>

      <p className="mt-6 text-sm text-muted">
        Already have an account?{' '}
        <Link to="/login" className="text-ink underline underline-offset-4">
          Sign in
        </Link>
      </p>
    </div>
  );
}
