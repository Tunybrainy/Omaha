import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

interface PaginationProps {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
}

export function Pagination({ page, totalPages, onChange }: PaginationProps) {
  if (totalPages <= 1) return null;

  const pages = Array.from({ length: totalPages }, (_, index) => index + 1).filter(
    (candidate) =>
      candidate === 1 ||
      candidate === totalPages ||
      Math.abs(candidate - page) <= 1,
  );

  return (
    <nav aria-label="Pagination" className="mt-14 flex items-center justify-center gap-1">
      <button
        type="button"
        onClick={() => onChange(page - 1)}
        disabled={page <= 1}
        className="flex size-10 items-center justify-center border border-line text-ink transition-colors hover:border-ink disabled:opacity-30"
        aria-label="Previous page"
      >
        <ChevronLeft className="size-4" />
      </button>
      {pages.map((candidate, index) => {
        const previous = pages[index - 1];
        const gap = previous && candidate - previous > 1;
        return (
          <span key={candidate} className="flex items-center">
            {gap ? <span className="px-2 text-muted">…</span> : null}
            <button
              type="button"
              onClick={() => onChange(candidate)}
              aria-current={candidate === page ? 'page' : undefined}
              className={cn(
                'flex size-10 items-center justify-center border text-xs tabular-nums transition-colors',
                candidate === page
                  ? 'border-ink bg-ink text-bone'
                  : 'border-line text-ink hover:border-ink',
              )}
            >
              {candidate}
            </button>
          </span>
        );
      })}
      <button
        type="button"
        onClick={() => onChange(page + 1)}
        disabled={page >= totalPages}
        className="flex size-10 items-center justify-center border border-line text-ink transition-colors hover:border-ink disabled:opacity-30"
        aria-label="Next page"
      >
        <ChevronRight className="size-4" />
      </button>
    </nav>
  );
}
