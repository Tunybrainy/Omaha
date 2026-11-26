import { Star } from 'lucide-react';
import { cn } from '@/lib/utils';

export function RatingStars({
  rating,
  count,
  size = 'sm',
  className,
}: {
  rating: number;
  count?: number;
  size?: 'sm' | 'md';
  className?: string;
}) {
  const rounded = Math.round(rating);
  return (
    <div className={cn('flex items-center gap-1.5', className)}>
      <div className="flex items-center gap-0.5" aria-hidden="true">
        {Array.from({ length: 5 }).map((_, index) => (
          <Star
            key={index}
            className={cn(
              size === 'sm' ? 'size-3' : 'size-3.5',
              index < rounded ? 'fill-ink text-ink' : 'fill-transparent text-line',
            )}
            strokeWidth={1.5}
          />
        ))}
      </div>
      <span className="sr-only">{`Rated ${rating.toFixed(1)} out of 5`}</span>
      {typeof count === 'number' ? <span className="text-xs text-muted">({count})</span> : null}
    </div>
  );
}
