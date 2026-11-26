import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, X } from 'lucide-react';
import { usePageMeta } from '@/hooks/usePageMeta';
import { useCategories, useProductFacets, useProducts } from '@/features/products/queries';
import { ProductGrid } from '@/components/products/ProductGrid';
import { ProductGridSkeleton } from '@/components/ui/Skeleton';
import { Pagination } from '@/components/ui/Pagination';
import { EmptyState, ErrorState } from '@/components/ui/States';
import { SortSelect } from '@/components/products/SortSelect';
import { ProductFilters, type FilterState } from '@/components/products/ProductFilters';
import { PAGE_SIZE } from '@/lib/constants';
import type { ProductSort } from '@/types/api';
import { formatMoney } from '@/lib/money';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/utils';

const VALID_SORTS: ProductSort[] = ['featured', 'newest', 'price-asc', 'price-desc', 'bestselling'];

export default function ShopPage() {
  const [params, setParams] = useSearchParams();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const categories = useCategories();
  const facets = useProductFacets();

  const categorySlug = params.get('category') ?? '';
  const categoryId = useMemo(
    () => categories.data?.find((category) => category.slug === categorySlug)?.id ?? '',
    [categories.data, categorySlug],
  );

  const filters: FilterState = useMemo(
    () => ({
      category: categorySlug,
      colors: params.get('color')?.split(',').filter(Boolean) ?? [],
      minPrice: params.get('min') ? Number(params.get('min')) * 100 : null,
      maxPrice: params.get('max') ? Number(params.get('max')) * 100 : null,
      inStockOnly: params.get('stock') === '1',
    }),
    [params, categorySlug],
  );

  const sortParam = params.get('sort') as ProductSort | null;
  const sort: ProductSort = sortParam && VALID_SORTS.includes(sortParam) ? sortParam : 'featured';
  const page = Math.max(1, Number(params.get('page') || 1));
  const search = params.get('search') ?? '';

  const query = {
    page,
    perPage: PAGE_SIZE,
    search: search || undefined,
    category: categoryId || undefined,
    colors: filters.colors,
    minPrice: filters.minPrice ?? undefined,
    maxPrice: filters.maxPrice ?? undefined,
    inStockOnly: filters.inStockOnly,
    sort,
  };

  const products = useProducts(query);

  usePageMeta({
    title: categorySlug
      ? categories.data?.find((category) => category.slug === categorySlug)?.name || 'Shop'
      : 'Shop all bags',
    description: 'Totes, shoulder bags, backpacks, crossbody pieces, travel bags and small goods from the atelier.',
  });

  function updateParams(next: Record<string, string | null>, options: { resetPage?: boolean } = {}) {
    const clone = new URLSearchParams(params);
    for (const [key, value] of Object.entries(next)) {
      if (!value) clone.delete(key);
      else clone.set(key, value);
    }
    if (options.resetPage !== false) clone.delete('page');
    setParams(clone, { replace: true });
  }

  function applyFilters(next: FilterState) {
    updateParams({
      category: next.category || null,
      color: next.colors.length ? next.colors.join(',') : null,
      min: next.minPrice ? String(next.minPrice / 100) : null,
      max: next.maxPrice ? String(next.maxPrice / 100) : null,
      stock: next.inStockOnly ? '1' : null,
    });
  }

  const totalItems = products.data?.totalItems ?? 0;
  const activeFilterCount =
    (categorySlug ? 1 : 0) +
    filters.colors.length +
    (filters.minPrice ? 1 : 0) +
    (filters.maxPrice ? 1 : 0) +
    (filters.inStockOnly ? 1 : 0);

  const activeCategory = categories.data?.find((category) => category.slug === categorySlug);

  const filterPanel = (
    <ProductFilters facets={facets.data} value={filters} onChange={applyFilters} />
  );

  return (
    <>
      <header className="border-b border-line bg-paper">
        <div className="container-page py-10 md:py-14">
          <nav aria-label="Breadcrumb" className="mb-5 text-[10px] uppercase tracking-[0.16em] text-muted">
            <a href="/" className="hover:text-ink">
              Home
            </a>
            <span className="mx-2">/</span>
            <span className="text-ink">{activeCategory?.name ?? 'Shop all'}</span>
          </nav>
          <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
            <div className="max-w-xl">
              <h1 className="text-h1">{activeCategory?.name ?? 'The collection'}</h1>
              <p className="mt-3 text-sm leading-relaxed text-muted">
                {activeCategory?.description ||
                  'Considered bags for every day — cut, stitched and finished by hand in Lagos.'}
              </p>
            </div>
            <p className="text-[11px] uppercase tracking-[0.14em] text-muted">
              {products.isLoading ? 'Loading pieces…' : `${totalItems} ${totalItems === 1 ? 'piece' : 'pieces'}`}
            </p>
          </div>
        </div>
      </header>

      <div className="container-page py-8">
        <div className="mb-7 flex flex-wrap items-center gap-3 border-b border-line pb-5">
          <ShopSearchInput
            key={search}
            initial={search}
            onSearch={(value) => updateParams({ search: value || null, page: null })}
          />
          <div className="ml-auto flex items-center gap-2">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="inline-flex h-10 items-center gap-2 border border-line bg-paper px-3 text-[11px] uppercase tracking-[0.12em] lg:hidden"
            >
              <SlidersHorizontal className="size-3.5" />
              Filters
              {activeFilterCount ? (
                <span className="flex size-4 items-center justify-center bg-ink text-[9px] text-bone">
                  {activeFilterCount}
                </span>
              ) : null}
            </button>
            <SortSelect value={sort} onChange={(value) => updateParams({ sort: value })} />
          </div>
        </div>

        <div className="grid gap-10 lg:grid-cols-[220px_1fr] xl:grid-cols-[240px_1fr]">
          <aside className="hidden lg:block">
            <div className="sticky top-28">{filterPanel}</div>
          </aside>

          <div>
            {activeFilterCount > 0 ? (
              <div className="mb-6 flex flex-wrap items-center gap-2">
                {categorySlug ? (
                  <FilterChip label={activeCategory?.name ?? categorySlug} onRemove={() => applyFilters({ ...filters, category: '' })} />
                ) : null}
                {filters.colors.map((color) => (
                  <FilterChip
                    key={color}
                    label={color}
                    onRemove={() =>
                      applyFilters({ ...filters, colors: filters.colors.filter((entry) => entry !== color) })
                    }
                  />
                ))}
                {filters.minPrice ? (
                  <FilterChip
                    label={`From ${formatMoney(filters.minPrice)}`}
                    onRemove={() => applyFilters({ ...filters, minPrice: null })}
                  />
                ) : null}
                {filters.maxPrice ? (
                  <FilterChip
                    label={`Up to ${formatMoney(filters.maxPrice)}`}
                    onRemove={() => applyFilters({ ...filters, maxPrice: null })}
                  />
                ) : null}
                {filters.inStockOnly ? (
                  <FilterChip label="In stock" onRemove={() => applyFilters({ ...filters, inStockOnly: false })} />
                ) : null}
                <button
                  type="button"
                  onClick={() => setParams(new URLSearchParams(), { replace: true })}
                  className="ml-1 text-[10px] uppercase tracking-[0.14em] text-muted underline underline-offset-4 hover:text-ink"
                >
                  Clear all
                </button>
              </div>
            ) : null}

            {products.isLoading ? (
              <ProductGridSkeleton count={PAGE_SIZE} />
            ) : products.isError ? (
              <ErrorState
                title="We could not load the collection"
                description="The store may be briefly unavailable. Please try again."
                onRetry={() => void products.refetch()}
              />
            ) : products.data?.items.length ? (
              <>
                <ProductGrid products={products.data.items} />
                <Pagination
                  page={products.data.page}
                  totalPages={products.data.totalPages}
                  onChange={(next) => {
                    updateParams({ page: next > 1 ? String(next) : null }, { resetPage: false });
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                />
              </>
            ) : (
              <EmptyState
                title="Nothing matches those filters"
                description="Try removing a filter, widening the price range, or searching for something else."
                action={
                  <Button
                    variant="secondary"
                    onClick={() => setParams(new URLSearchParams(), { replace: true })}
                  >
                    Clear filters
                  </Button>
                }
              />
            )}
          </div>
        </div>
      </div>

      {drawerOpen ? (
        <div className="fixed inset-0 z-[70] lg:hidden" role="dialog" aria-modal="true" aria-label="Filters">
          <div className="absolute inset-0 bg-ink/40" onClick={() => setDrawerOpen(false)} />
          <div className="absolute inset-y-0 right-0 w-full max-w-sm overflow-y-auto bg-bone p-5">
            <div className="mb-6 flex items-center justify-between border-b border-line pb-4">
              <h2 className="text-xl">Filters</h2>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="flex size-9 items-center justify-center"
                aria-label="Close filters"
              >
                <X className="size-5" />
              </button>
            </div>
            {filterPanel}
            <Button className="mt-8 w-full" onClick={() => setDrawerOpen(false)}>
              View {totalItems} {totalItems === 1 ? 'piece' : 'pieces'}
            </Button>
          </div>
        </div>
      ) : null}
    </>
  );
}

function ShopSearchInput({
  initial,
  onSearch,
}: {
  initial: string;
  onSearch: (value: string) => void;
}) {
  const [value, setValue] = useState(initial);
  const callback = useRef(onSearch);

  useEffect(() => {
    callback.current = onSearch;
  }, [onSearch]);

  useEffect(() => {
    if (value === initial) return;
    const timer = window.setTimeout(() => callback.current(value.trim()), 400);
    return () => window.clearTimeout(timer);
  }, [value, initial]);

  return (
    <div className="relative flex-1 sm:max-w-xs">
      <label htmlFor="shop-search" className="sr-only">
        Search the collection
      </label>
      <input
        id="shop-search"
        type="search"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        placeholder="Search the collection"
        className="h-10 w-full border border-line bg-paper px-3 text-sm focus:border-ink focus:outline-none"
      />
    </div>
  );
}

function FilterChip({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 border border-line bg-paper px-2.5 py-1 text-[10px] uppercase tracking-[0.12em]')}>
      {label}
      <button type="button" onClick={onRemove} aria-label={`Remove ${label} filter`} className="text-muted hover:text-ink">
        <X className="size-3" />
      </button>
    </span>
  );
}
