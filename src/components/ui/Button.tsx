import type { ComponentProps, ReactNode } from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'link' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

const VARIANTS: Record<ButtonVariant, string> = {
  primary: 'bg-ink text-bone hover:bg-ink/85 border border-ink',
  secondary: 'bg-transparent text-ink border border-ink/25 hover:border-ink',
  ghost: 'bg-transparent text-ink border border-transparent hover:bg-ink/5',
  link: 'border-0 px-0 py-0 text-ink underline decoration-line underline-offset-4 hover:decoration-ink',
  danger: 'bg-danger text-paper border border-danger hover:bg-danger/90',
};

const SIZES: Record<ButtonSize, string> = {
  sm: 'h-9 px-4 text-[11px]',
  md: 'h-11 px-6 text-[11px]',
  lg: 'h-13 px-8 text-xs',
};

export function buttonClass(variant: ButtonVariant = 'primary', size: ButtonSize = 'md', className?: string) {
  return cn(
    'inline-flex select-none items-center justify-center gap-2 uppercase tracking-[0.16em] transition-colors disabled:cursor-not-allowed disabled:opacity-50',
    VARIANTS[variant],
    variant === 'link' ? '' : SIZES[size],
    className,
  );
}

interface ButtonProps extends ComponentProps<'button'> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  children?: ReactNode;
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  className,
  children,
  disabled,
  ...props
}: ButtonProps) {
  return (
    <button
      className={buttonClass(variant, size, className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : null}
      {children}
    </button>
  );
}
