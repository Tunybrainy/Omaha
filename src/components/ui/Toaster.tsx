import { X } from 'lucide-react';
import { useToastStore } from '@/stores/toast';
import { cn } from '@/lib/utils';

const TONES = {
  success: 'border-success/40 text-success',
  error: 'border-danger/40 text-danger',
  info: 'border-ink/20 text-ink',
};

export function Toaster() {
  const toasts = useToastStore((state) => state.toasts);
  const dismiss = useToastStore((state) => state.dismiss);

  if (!toasts.length) return null;

  return (
    <div
      className="fixed inset-x-4 bottom-4 z-[80] flex flex-col items-center gap-2 sm:inset-x-auto sm:right-6 sm:bottom-6 sm:items-end"
      role="status"
      aria-live="polite"
    >
      {toasts.map((item) => (
        <div
          key={item.id}
          className={cn(
            'flex w-full max-w-sm items-start justify-between gap-4 border bg-paper px-4 py-3 text-sm shadow-[0_18px_40px_-24px_rgba(23,21,15,0.4)]',
            TONES[item.tone],
          )}
        >
          <span className="text-ink">{item.message}</span>
          <button
            type="button"
            onClick={() => dismiss(item.id)}
            className="text-muted transition-colors hover:text-ink"
            aria-label="Dismiss notification"
          >
            <X className="size-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}
