import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

type BadgeTone = 'neutral' | 'success' | 'warning' | 'danger' | 'accent';

const TONES: Record<BadgeTone, string> = {
  neutral: 'border-line bg-bone text-muted',
  success: 'border-success/25 bg-success/10 text-success',
  warning: 'border-warning/25 bg-warning/10 text-warning',
  danger: 'border-danger/25 bg-danger/10 text-danger',
  accent: 'border-accent/25 bg-accent/10 text-accent',
};

export function Badge({
  children,
  tone = 'neutral',
  className,
}: {
  children: ReactNode;
  tone?: BadgeTone;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center border px-2 py-0.5 text-[10px] uppercase tracking-[0.14em]',
        TONES[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function statusTone(status: string): BadgeTone {
  switch (status) {
    case 'paid':
    case 'delivered':
    case 'approved':
    case 'active':
      return 'success';
    case 'pending':
    case 'processing':
    case 'confirmed':
      return 'warning';
    case 'failed':
    case 'cancelled':
    case 'rejected':
      return 'danger';
    case 'refunded':
    case 'shipped':
      return 'accent';
    default:
      return 'neutral';
  }
}
