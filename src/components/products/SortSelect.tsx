import { ChevronDown } from 'lucide-react';
import { SORT_OPTIONS } from '@/lib/constants';
import type { ProductSort } from '@/types/api';

export function SortSelect({ value, onChange }: { value: ProductSort; onChange: (value: ProductSort) => void }) {
  return (
    <div className="relative inline-flex items-center">
      <label htmlFor="sort" className="sr-only">
        Sort products
      </label>
      <select
        id="sort"
        value={value}
        onChange={(event) => onChange(event.target.value as ProductSort)}
        className="h-10 appearance-none border border-line bg-paper pl-3 pr-9 text-[11px] uppercase tracking-[0.12em] text-ink focus:border-ink focus:outline-none"
      >
        {SORT_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3 size-3.5 text-muted" aria-hidden="true" />
    </div>
  );
}
