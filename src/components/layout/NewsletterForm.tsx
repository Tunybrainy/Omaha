import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowRight } from 'lucide-react';
import { newsletterSchema } from '@/lib/validations';
import { newsletterService } from '@/services/newsletterService';
import { toast } from '@/stores/toast';
import { cn } from '@/lib/utils';

type FormValues = z.infer<typeof newsletterSchema>;

export function NewsletterForm({ tone = 'light', className }: { tone?: 'light' | 'dark'; className?: string }) {
  const [done, setDone] = useState(false);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(newsletterSchema), defaultValues: { email: '' } });

  const onSubmit = async (values: FormValues) => {
    try {
      await newsletterService.subscribe(values.email);
      setDone(true);
      reset();
      toast.success('You are on the list. Look out for our next letter.');
    } catch (error) {
      const message =
        error instanceof Error && /already|duplicate|unique/i.test(error.message)
          ? 'This email is already subscribed.'
          : 'We could not add you to the list. Please try again.';
      toast.error(message);
    }
  };

  return (
    <div className={className}>
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <label
          htmlFor={`newsletter-${tone}`}
          className={cn(
            'mb-3 block text-eyebrow uppercase tracking-[0.18em]',
            tone === 'dark' ? 'text-bone/60' : 'text-muted',
          )}
        >
          Join the letter
        </label>
        <div className="flex items-center gap-3">
          <input
            id={`newsletter-${tone}`}
            type="email"
            autoComplete="email"
            placeholder="your@email.com"
            className={cn(
              'h-11 w-full border-0 border-b bg-transparent text-sm focus:outline-none',
              tone === 'dark'
                ? 'border-bone/25 text-bone placeholder:text-bone/40 focus:border-bone'
                : 'border-line text-ink placeholder:text-muted/70 focus:border-ink',
            )}
            aria-invalid={Boolean(errors.email) || undefined}
            {...register('email')}
          />
          <button
            type="submit"
            disabled={isSubmitting}
            aria-label="Subscribe to the newsletter"
            className={cn(
              'flex size-10 shrink-0 items-center justify-center border transition-colors disabled:opacity-50',
              tone === 'dark'
                ? 'border-bone/30 text-bone hover:bg-bone hover:text-ink'
                : 'border-ink text-ink hover:bg-ink hover:text-bone',
            )}
          >
            <ArrowRight className="size-4" strokeWidth={1.5} />
          </button>
        </div>
        {errors.email ? (
          <p className={cn('mt-2 text-xs', tone === 'dark' ? 'text-bone/70' : 'text-danger')} role="alert">
            {errors.email.message}
          </p>
        ) : done ? (
          <p className={cn('mt-2 text-xs', tone === 'dark' ? 'text-bone/70' : 'text-success')}>
            Thank you — you are subscribed.
          </p>
        ) : null}
      </form>
    </div>
  );
}
