import { formatMoney } from '@/lib/money';
import { cn } from '@/lib/utils';

interface PriceProps {
  amount: number;
  compareAt?: number;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function Price({ amount, compareAt, size = 'md', className }: PriceProps) {
  const discounted = typeof compareAt === 'number' && compareAt > amount;
  return (
    <span className={cn('inline-flex items-baseline gap-2 tabular-nums', className)}>
      <span
        className={cn(
          size === 'sm' && 'text-sm',
          size === 'md' && 'text-[15px]',
          size === 'lg' && 'text-xl',
          discounted && 'text-accent',
        )}
      >
        {formatMoney(amount)}
      </span>
      {discounted ? (
        <span className="text-xs text-muted line-through">{formatMoney(compareAt)}</span>
      ) : null}
    </span>
  );
}

export function discountPercent(price: number, compareAt: number): number | null {
  if (!compareAt || compareAt <= price) return null;
  return Math.round(((compareAt - price) / compareAt) * 100);
}
