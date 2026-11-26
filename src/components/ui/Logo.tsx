import { Link } from 'react-router-dom';
import { brand } from '@/config/brand';
import { cn } from '@/lib/utils';

export function Logo({ className, onClick }: { className?: string; onClick?: () => void }) {
  return (
    <Link
      to="/"
      onClick={onClick}
      className={cn('inline-flex items-center gap-2', className)}
      aria-label={`${brand.name} home`}
    >
      {brand.logo.mark ? (
        <img src={brand.logo.mark} alt="" className="h-7 w-auto" />
      ) : (
        <span className="font-display text-[1.6rem] leading-none tracking-[0.24em] text-ink">
          {brand.logo.wordmark}
        </span>
      )}
    </Link>
  );
}
