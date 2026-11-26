import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Pencil, Plus, Star, Trash2 } from 'lucide-react';
import { useAdminProducts } from '@/features/admin/queries';
import { adminService } from '@/services/adminService';
import { productImageUrl } from '@/lib/images';
import { formatMoney } from '@/lib/money';
import { toast } from '@/stores/toast';
import { queryKeys } from '@/lib/query-keys';
import { AdminPageHeader, Panel, Td, Th } from '@/components/admin/AdminUI';
import { Button, buttonClass } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Spinner } from '@/components/ui/Spinner';
import { Pagination } from '@/components/ui/Pagination';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import type { Product } from '@/types/models';

export default function AdminProductsPage() {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebouncedValue(search, 350);
  const queryClient = useQueryClient();

  const products = useAdminProducts({
    page,
    perPage: 20,
    search: debouncedSearch,
    status: status === 'all' ? undefined : status,
  });

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ['admin', 'products'] });
    void queryClient.invalidateQueries({ queryKey: queryKeys.admin.stats });
  };

  const toggle = useMutation({
    mutationFn: (product: Product) =>
      adminService.updateProduct(product.id, {
        name: product.name,
        slug: product.slug,
        short_description: product.short_description,
        description: product.description,
        category: product.category,
        price: product.price,
        discount_price: product.discount_price,
        sku: product.sku,
        tags: product.tags ?? [],
        colors: product.colors ?? [],
        sizes: product.sizes ?? [],
        specifications: product.specifications ?? [],
        featured: product.featured,
        best_seller: product.best_seller,
        published: !product.published,
        stock: product.stock,
        seo_title: product.seo_title,
        seo_description: product.seo_description,
      }),
    onSuccess: () => {
      invalidate();
      toast.success('Product visibility updated.');
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const toggleFeatured = useMutation({
    mutationFn: (product: Product) =>
      adminService.updateProduct(product.id, {
        name: product.name,
        slug: product.slug,
        short_description: product.short_description,
        description: product.description,
        category: product.category,
        price: product.price,
        discount_price: product.discount_price,
        sku: product.sku,
        tags: product.tags ?? [],
        colors: product.colors ?? [],
        sizes: product.sizes ?? [],
        specifications: product.specifications ?? [],
        featured: !product.featured,
        best_seller: product.best_seller,
        published: product.published,
        stock: product.stock,
        seo_title: product.seo_title,
        seo_description: product.seo_description,
      }),
    onSuccess: () => {
      invalidate();
      toast.success('Featured status updated.');
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const remove = useMutation({
    mutationFn: (id: string) => adminService.deleteProduct(id),
    onSuccess: () => {
      invalidate();
      toast.success('Product deleted.');
    },
    onError: (error: Error) => toast.error(error.message),
  });

  return (
    <>
      <AdminPageHeader
        eyebrow="Catalogue"
        title="Products"
        description="Create pieces, manage pricing and publish to the storefront."
        action={
          <Link to="/admin/products/new" className={buttonClass('primary', 'sm')}>
            <Plus className="size-3.5" /> New product
          </Link>
        }
      />

      <div className="mb-5 flex flex-wrap gap-3">
        <div className="w-full sm:max-w-xs">
          <label htmlFor="product-search" className="sr-only">
            Search products
          </label>
          <input
            id="product-search"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            placeholder="Search name, SKU or slug"
            className="field h-10 text-sm"
          />
        </div>
        <div>
          <label htmlFor="product-status" className="sr-only">
            Filter by status
          </label>
          <select
            id="product-status"
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              setPage(1);
            }}
            className="field h-10 text-sm"
          >
            <option value="all">All statuses</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
          </select>
        </div>
      </div>

      <Panel>
        {products.isLoading ? (
          <Spinner />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px]">
              <thead>
                <tr>
                  <Th>Product</Th>
                  <Th>Category</Th>
                  <Th>Price</Th>
                  <Th>Stock</Th>
                  <Th>Status</Th>
                  <Th className="text-right">Actions</Th>
                </tr>
              </thead>
              <tbody>
                {products.data?.items.map((product) => (
                  <tr key={product.id}>
                    <Td>
                      <div className="flex items-center gap-3">
                        <div className="size-12 shrink-0 overflow-hidden bg-line/30">
                          {productImageUrl(product, 0, '480x640') ? (
                            <img
                              src={productImageUrl(product, 0, '480x640')}
                              alt=""
                              className="h-full w-full object-cover"
                              loading="lazy"
                            />
                          ) : null}
                        </div>
                        <div>
                          <p>{product.name}</p>
                          <p className="text-[10px] uppercase tracking-[0.1em] text-muted">{product.sku}</p>
                        </div>
                      </div>
                    </Td>
                    <Td className="text-muted">{product.expand?.category?.name ?? '—'}</Td>
                    <Td className="tabular-nums">
                      {formatMoney(product.discount_price > 0 ? product.discount_price : product.price)}
                      {product.discount_price > 0 ? (
                        <span className="ml-1 text-[10px] text-muted line-through">{formatMoney(product.price)}</span>
                      ) : null}
                    </Td>
                    <Td className={product.stock <= 4 ? 'text-danger' : ''}>{product.stock}</Td>
                    <Td>
                      <div className="flex flex-wrap gap-1">
                        <Badge tone={product.published ? 'success' : 'neutral'}>
                          {product.published ? 'Published' : 'Draft'}
                        </Badge>
                        {product.featured ? <Badge tone="accent">Featured</Badge> : null}
                      </div>
                    </Td>
                    <Td>
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => toggleFeatured.mutate(product)}
                          className="flex size-8 items-center justify-center text-muted hover:text-accent"
                          aria-label={product.featured ? 'Unfeature product' : 'Feature product'}
                        >
                          <Star className={product.featured ? 'size-3.5 fill-accent text-accent' : 'size-3.5'} />
                        </button>
                        <Link
                          to={`/admin/products/${product.id}`}
                          className="flex size-8 items-center justify-center text-muted hover:text-ink"
                          aria-label="Edit product"
                        >
                          <Pencil className="size-3.5" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => toggle.mutate(product)}
                          className="border border-line px-2 py-1 text-[9px] uppercase tracking-[0.1em] text-muted hover:border-ink hover:text-ink"
                        >
                          {product.published ? 'Unpublish' : 'Publish'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm(`Delete “${product.name}”? This cannot be undone.`)) {
                              remove.mutate(product.id);
                            }
                          }}
                          className="flex size-8 items-center justify-center text-muted hover:text-danger"
                          aria-label="Delete product"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>
                    </Td>
                  </tr>
                ))}
                {!products.data?.items.length ? (
                  <tr>
                    <Td className="text-muted">No products match those filters.</Td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      {products.data ? (
        <Pagination page={products.data.page} totalPages={products.data.totalPages} onChange={setPage} />
      ) : null}

      <p className="mt-4 text-xs text-muted">
        Deleting a product also removes its variants from the catalogue. Existing orders keep their
        snapshots.
      </p>
      <Button variant="link" className="mt-2 text-xs" onClick={invalidate}>
        Refresh
      </Button>
    </>
  );
}
