import { Minus, Plus } from 'lucide-react';
import { cn } from '@/lib/utils';

interface QuantityStepperProps {
  value: number;
  max: number;
  onChange: (value: number) => void;
  disabled?: boolean;
  label?: string;
  className?: string;
}

export function QuantityStepper({ value, max, onChange, disabled, label = 'Quantity', className }: QuantityStepperProps) {
  const limit = Math.max(1, max);
  return (
    <div className={cn('inline-flex h-11 items-center border border-line bg-paper', className)}>
      <button
        type="button"
        className="flex h-full w-10 items-center justify-center text-ink transition-colors hover:bg-bone disabled:opacity-40"
        onClick={() => onChange(Math.max(1, value - 1))}
        disabled={disabled || value <= 1}
        aria-label={`Decrease ${label.toLowerCase()}`}
      >
        <Minus className="size-3.5" />
      </button>
      <label className="sr-only" htmlFor={`qty-${label}`}>
        {label}
      </label>
      <input
        id={`qty-${label}`}
        type="number"
        className="h-full w-10 border-0 bg-transparent text-center text-sm tabular-nums focus:outline-none"
        value={value}
        min={1}
        max={limit}
        disabled={disabled}
        onChange={(event) => {
          const next = Number(event.target.value);
          if (Number.isFinite(next)) onChange(Math.min(limit, Math.max(1, Math.floor(next))));
        }}
      />
      <button
        type="button"
        className="flex h-full w-10 items-center justify-center text-ink transition-colors hover:bg-bone disabled:opacity-40"
        onClick={() => onChange(Math.min(limit, value + 1))}
        disabled={disabled || value >= limit}
        aria-label={`Increase ${label.toLowerCase()}`}
      >
        <Plus className="size-3.5" />
      </button>
    </div>
  );
}
