import type { ProductFacets } from '@/types/api';
import { formatMoney } from '@/lib/money';
import { cn } from '@/lib/utils';

export interface FilterState {
  category: string;
  colors: string[];
  minPrice: number | null;
  maxPrice: number | null;
  inStockOnly: boolean;
}

export function emptyFilters(): FilterState {
  return { category: '', colors: [], minPrice: null, maxPrice: null, inStockOnly: false };
}

export function ProductFilters({
  facets,
  value,
  onChange,
}: {
  facets: ProductFacets | undefined;
  value: FilterState;
  onChange: (next: FilterState) => void;
}) {
  const colors = facets?.colors ?? [];
  const categories = facets?.categories ?? [];

  const toggleColor = (color: string) => {
    onChange({
      ...value,
      colors: value.colors.includes(color)
        ? value.colors.filter((entry) => entry !== color)
        : [...value.colors, color],
    });
  };

  return (
    <div className="space-y-9">
      <section aria-labelledby="filter-category">
        <h2 id="filter-category" className="eyebrow mb-4">
          Category
        </h2>
        <ul className="space-y-2.5 text-sm">
          <li>
            <button
              type="button"
              onClick={() => onChange({ ...value, category: '' })}
              className={cn('transition-colors hover:text-ink', value.category === '' ? 'text-ink' : 'text-muted')}
              aria-pressed={value.category === ''}
            >
              All bags
            </button>
          </li>
          {categories.map((category) => (
            <li key={category.id}>
              <button
                type="button"
                onClick={() => onChange({ ...value, category: category.slug })}
                className={cn(
                  'transition-colors hover:text-ink',
                  value.category === category.slug ? 'text-ink' : 'text-muted',
                )}
                aria-pressed={value.category === category.slug}
              >
                {category.name}
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="filter-colour">
        <h2 id="filter-colour" className="eyebrow mb-4">
          Colour
        </h2>
        <ul className="space-y-2.5 text-sm">
          {colors.map((color) => (
            <li key={color.value}>
              <label className="flex cursor-pointer items-center gap-3 text-muted hover:text-ink">
                <input
                  type="checkbox"
                  checked={value.colors.includes(color.value)}
                  onChange={() => toggleColor(color.value)}
                  className="size-3.5 accent-ink"
                />
                <span className="flex-1">{color.value}</span>
                <span className="text-xs text-muted/70">{color.count}</span>
              </label>
            </li>
          ))}
          {!colors.length ? <li className="text-sm text-muted">No colour filters available.</li> : null}
        </ul>
      </section>

      <section aria-labelledby="filter-price">
        <h2 id="filter-price" className="eyebrow mb-4">
          Price
        </h2>
        <div className="flex items-center gap-2">
          <label className="sr-only" htmlFor="min-price">
            Minimum price
          </label>
          <input
            id="min-price"
            type="number"
            inputMode="numeric"
            placeholder="Min"
            value={value.minPrice ? value.minPrice / 100 : ''}
            onChange={(event) =>
              onChange({
                ...value,
                minPrice: event.target.value ? Number(event.target.value) * 100 : null,
              })
            }
            className="field h-10 px-3 text-sm"
            min={0}
          />
          <span className="text-muted">–</span>
          <label className="sr-only" htmlFor="max-price">
            Maximum price
          </label>
          <input
            id="max-price"
            type="number"
            inputMode="numeric"
            placeholder="Max"
            value={value.maxPrice ? value.maxPrice / 100 : ''}
            onChange={(event) =>
              onChange({
                ...value,
                maxPrice: event.target.value ? Number(event.target.value) * 100 : null,
              })
            }
            className="field h-10 px-3 text-sm"
            min={0}
          />
        </div>
        {facets ? (
          <p className="mt-3 text-xs text-muted">
            Collection prices from {formatMoney(facets.priceRange.min)} to {formatMoney(facets.priceRange.max)}
          </p>
        ) : null}
      </section>

      <section aria-labelledby="filter-stock">
        <h2 id="filter-stock" className="eyebrow mb-4">
          Availability
        </h2>
        <label className="flex cursor-pointer items-center gap-3 text-sm text-muted hover:text-ink">
          <input
            type="checkbox"
            checked={value.inStockOnly}
            onChange={(event) => onChange({ ...value, inStockOnly: event.target.checked })}
            className="size-3.5 accent-ink"
          />
          In stock only
        </label>
      </section>

      <button
        type="button"
        onClick={() => onChange(emptyFilters())}
        className="text-[11px] uppercase tracking-[0.16em] text-muted underline decoration-line underline-offset-4 hover:text-ink"
      >
        Clear filters
      </button>
    </div>
  );
}
