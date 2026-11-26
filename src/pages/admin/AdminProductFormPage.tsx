import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useFieldArray, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Plus, Trash2, Upload } from 'lucide-react';
import { useAdminCategories, useAdminProduct } from '@/features/admin/queries';
import { adminService } from '@/services/adminService';
import { queryKeys } from '@/lib/query-keys';
import { adminProductSchema } from '@/lib/validations';
import { koboToNaira, nairaToKobo, formatMoney } from '@/lib/money';
import { productImageUrl } from '@/lib/images';
import { slugify } from '@/lib/utils';
import { errorMessage } from '@/lib/errors';
import { toast } from '@/stores/toast';
import { AdminPageHeader, Panel } from '@/components/admin/AdminUI';
import { Input, Select, Textarea } from '@/components/ui/Field';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Spinner';
import { Badge } from '@/components/ui/Badge';
import type { AdminProductInput } from '@/types/api';

type FormValues = z.infer<typeof adminProductSchema>;

const DEFAULTS: FormValues = {
  name: '',
  slug: '',
  category: '',
  short_description: '',
  description: '',
  price: 0,
  discount_price: 0,
  sku: '',
  stock: 0,
  colors: '',
  sizes: 'One size',
  tags: '',
  specifications: [{ label: '', value: '' }],
  featured: false,
  best_seller: false,
  published: true,
  seo_title: '',
  seo_description: '',
};

function splitList(value: string): string[] {
  return value
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean);
}

export default function AdminProductFormPage() {
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const product = useAdminProduct(id);
  const categories = useAdminCategories();
  const [images, setImages] = useState<File[]>([]);
  const [slugTouched, setSlugTouched] = useState(isEdit);

  const form = useForm<FormValues>({
    resolver: zodResolver(adminProductSchema),
    defaultValues: DEFAULTS,
  });
  const { fields, append, remove } = useFieldArray({ control: form.control, name: 'specifications' });

  useEffect(() => {
    if (!product.data) return;
    const item = product.data;
    form.reset({
      name: item.name,
      slug: item.slug,
      category: item.category,
      short_description: item.short_description,
      description: item.description,
      price: koboToNaira(item.price),
      discount_price: koboToNaira(item.discount_price),
      sku: item.sku,
      stock: item.stock,
      colors: (item.colors ?? []).join(', '),
      sizes: (item.sizes ?? []).join(', '),
      tags: (item.tags ?? []).join(', '),
      specifications: item.specifications?.length ? item.specifications : [{ label: '', value: '' }],
      featured: item.featured,
      best_seller: item.best_seller,
      published: item.published,
      seo_title: item.seo_title,
      seo_description: item.seo_description,
    });
  }, [product.data, form]);

  const save = useMutation({
    mutationFn: async (values: FormValues) => {
      const input: AdminProductInput = {
        name: values.name,
        slug: values.slug,
        short_description: values.short_description,
        description: values.description,
        category: values.category,
        price: nairaToKobo(values.price),
        discount_price: nairaToKobo(values.discount_price || 0),
        sku: values.sku,
        tags: splitList(values.tags),
        colors: splitList(values.colors),
        sizes: splitList(values.sizes),
        specifications: values.specifications.filter((spec) => spec.label.trim() && spec.value.trim()),
        featured: values.featured,
        best_seller: values.best_seller,
        published: values.published,
        stock: Math.max(0, Math.floor(values.stock)),
        seo_title: values.seo_title,
        seo_description: values.seo_description,
        images,
      };
      if (isEdit && id) return adminService.updateProduct(id, input);
      return adminService.createProduct(input);
    },
    onSuccess: (saved) => {
      void queryClient.invalidateQueries({ queryKey: ['admin', 'products'] });
      void queryClient.invalidateQueries({ queryKey: queryKeys.admin.stats });
      void queryClient.invalidateQueries({ queryKey: queryKeys.products.all });
      toast.success(isEdit ? 'Product updated.' : 'Product created.');
      if (!isEdit) navigate(`/admin/products/${saved.id}`, { replace: true });
    },
    onError: (error) => toast.error(errorMessage(error, 'We could not save this product.')),
  });

  const variants = useQuery({
    queryKey: ['admin', 'variants', id ?? ''],
    queryFn: () => adminService.variants(id as string),
    enabled: Boolean(id),
  });

  const [variantDraft, setVariantDraft] = useState({
    color: '',
    size: 'One size',
    sku: '',
    stock: 0,
    price_override: 0,
  });

  const addVariant = useMutation({
    mutationFn: () =>
      adminService.createVariant({
        product: id as string,
        color: variantDraft.color,
        size: variantDraft.size,
        sku: variantDraft.sku,
        stock: Number(variantDraft.stock),
        price_override: nairaToKobo(Number(variantDraft.price_override)),
        active: true,
      }),
    onSuccess: () => {
      void variants.refetch();
      void queryClient.invalidateQueries({ queryKey: ['admin', 'products'] });
      setVariantDraft({ color: '', size: 'One size', sku: '', stock: 0, price_override: 0 });
      toast.success('Variant added.');
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const updateVariant = useMutation({
    mutationFn: ({ variantId, stock }: { variantId: string; stock: number }) =>
      adminService.updateVariant(variantId, { stock }),
    onSuccess: () => {
      void variants.refetch();
      toast.success('Variant stock updated.');
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const deleteVariant = useMutation({
    mutationFn: (variantId: string) => adminService.deleteVariant(variantId),
    onSuccess: () => {
      void variants.refetch();
      toast.success('Variant removed.');
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const existingImages = useMemo(
    () => (product.data?.images ?? []).map((_, index) => productImageUrl(product.data!, index, '480x640')),
    [product.data],
  );

  if (isEdit && product.isLoading) return <Spinner label="Loading product" />;

  return (
    <>
      <AdminPageHeader
        eyebrow="Catalogue"
        title={isEdit ? product.data?.name || 'Edit product' : 'New product'}
        description={
          isEdit
            ? 'Update pricing, imagery, stock and publishing status.'
            : 'Create a piece and publish it to the storefront.'
        }
        action={
          <Link to="/admin/products" className="inline-flex items-center gap-2 text-[10px] uppercase tracking-[0.14em] text-muted hover:text-ink">
            <ArrowLeft className="size-3.5" /> All products
          </Link>
        }
      />

      <form onSubmit={form.handleSubmit((values) => save.mutate(values))} className="grid gap-6 xl:grid-cols-[1.6fr_1fr]" noValidate>
        <div className="space-y-6">
          <Panel title="Details">
            <div className="grid gap-5 sm:grid-cols-2">
              <Input
                label="Name"
                {...form.register('name', {
                  onChange: (event) => {
                    if (!slugTouched) form.setValue('slug', slugify(event.target.value));
                  },
                })}
                error={form.formState.errors.name?.message}
                required
              />
              <Input
                label="Slug"
                {...form.register('slug', { onChange: () => setSlugTouched(true) })}
                error={form.formState.errors.slug?.message}
                hint="Used in the product URL."
                required
              />
              <Select label="Category" {...form.register('category')} error={form.formState.errors.category?.message} required>
                <option value="">Select a category</option>
                {categories.data?.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </Select>
              <Input label="SKU" {...form.register('sku')} error={form.formState.errors.sku?.message} />
              <Textarea
                label="Short description"
                wrapperClassName="sm:col-span-2"
                {...form.register('short_description')}
                error={form.formState.errors.short_description?.message}
              />
              <Textarea
                label="Description"
                wrapperClassName="sm:col-span-2"
                className="min-h-40"
                {...form.register('description')}
                error={form.formState.errors.description?.message}
              />
            </div>
          </Panel>

          <Panel title="Pricing & stock">
            <div className="grid gap-5 sm:grid-cols-3">
              <Input
                label="Price (₦)"
                type="number"
                step="0.01"
                {...form.register('price', { valueAsNumber: true })}
                error={form.formState.errors.price?.message}
                required
              />
              <Input
                label="Discount price (₦)"
                type="number"
                step="0.01"
                {...form.register('discount_price', { valueAsNumber: true })}
                error={form.formState.errors.discount_price?.message}
                hint="Leave 0 for no discount."
              />
              <Input
                label="Stock"
                type="number"
                {...form.register('stock', { valueAsNumber: true })}
                error={form.formState.errors.stock?.message}
                required
              />
              <Input label="Colours (comma separated)" wrapperClassName="sm:col-span-2" {...form.register('colors')} />
              <Input label="Sizes (comma separated)" {...form.register('sizes')} />
              <Input label="Tags (comma separated)" wrapperClassName="sm:col-span-3" {...form.register('tags')} />
            </div>
          </Panel>

          <Panel title="Specifications">
            <div className="space-y-3">
              {fields.map((field, index) => (
                <div key={field.id} className="flex flex-col gap-2 sm:flex-row sm:items-end">
                  <Input label="Label" {...form.register(`specifications.${index}.label`)} />
                  <Input label="Value" {...form.register(`specifications.${index}.value`)} />
                  <Button type="button" variant="ghost" onClick={() => remove(index)} aria-label="Remove specification">
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              ))}
            </div>
            <Button type="button" variant="secondary" size="sm" className="mt-4" onClick={() => append({ label: '', value: '' })}>
              <Plus className="size-3.5" /> Add specification
            </Button>
          </Panel>

          {isEdit ? (
            <Panel title="Variants">
              {variants.isLoading ? (
                <Spinner />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[520px]">
                    <thead>
                      <tr className="text-[10px] uppercase tracking-[0.12em] text-muted">
                        <th className="py-2 text-left font-normal">Colour</th>
                        <th className="py-2 text-left font-normal">Size</th>
                        <th className="py-2 text-left font-normal">SKU</th>
                        <th className="py-2 text-left font-normal">Stock</th>
                        <th className="py-2 text-left font-normal">Price override</th>
                        <th className="py-2" />
                      </tr>
                    </thead>
                    <tbody>
                      {variants.data?.map((variant) => (
                        <tr key={variant.id} className="border-t border-line/60">
                          <td className="py-2 pr-2 text-sm">{variant.color}</td>
                          <td className="py-2 pr-2 text-sm">{variant.size}</td>
                          <td className="py-2 pr-2 text-xs text-muted">{variant.sku}</td>
                          <td className="py-2 pr-2">
                            <input
                              type="number"
                              defaultValue={variant.stock}
                              min={0}
                              className="field h-8 w-20 px-2 text-sm"
                              aria-label={`Stock for ${variant.color} ${variant.size}`}
                              onBlur={(event) => {
                                const value = Math.max(0, Number(event.target.value));
                                if (value !== variant.stock) updateVariant.mutate({ variantId: variant.id, stock: value });
                              }}
                            />
                          </td>
                          <td className="py-2 pr-2 text-xs tabular-nums">
                            {variant.price_override ? formatMoney(variant.price_override) : '—'}
                          </td>
                          <td className="py-2 text-right">
                            <button
                              type="button"
                              onClick={() => {
                                if (window.confirm('Remove this variant?')) deleteVariant.mutate(variant.id);
                              }}
                              aria-label="Delete variant"
                              className="text-muted hover:text-danger"
                            >
                              <Trash2 className="size-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                      {!variants.data?.length ? (
                        <tr>
                          <td colSpan={6} className="py-3 text-sm text-muted">
                            No variants. The product uses its base stock.
                          </td>
                        </tr>
                      ) : null}
                    </tbody>
                  </table>
                </div>
              )}

              <div className="mt-5 grid gap-3 border-t border-line pt-5 sm:grid-cols-5">
                <Input
                  label="Colour"
                  value={variantDraft.color}
                  onChange={(event) => setVariantDraft({ ...variantDraft, color: event.target.value })}
                />
                <Input
                  label="Size"
                  value={variantDraft.size}
                  onChange={(event) => setVariantDraft({ ...variantDraft, size: event.target.value })}
                />
                <Input
                  label="SKU"
                  value={variantDraft.sku}
                  onChange={(event) => setVariantDraft({ ...variantDraft, sku: event.target.value })}
                />
                <Input
                  label="Stock"
                  type="number"
                  value={variantDraft.stock}
                  onChange={(event) => setVariantDraft({ ...variantDraft, stock: Number(event.target.value) })}
                />
                <Input
                  label="Price (₦)"
                  type="number"
                  value={variantDraft.price_override}
                  onChange={(event) =>
                    setVariantDraft({ ...variantDraft, price_override: Number(event.target.value) })
                  }
                />
              </div>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                className="mt-3"
                onClick={() => addVariant.mutate()}
                loading={addVariant.isPending}
                disabled={!variantDraft.color}
              >
                <Plus className="size-3.5" /> Add variant
              </Button>
            </Panel>
          ) : null}
        </div>

        <div className="space-y-6">
          <Panel title="Publishing">
            <div className="space-y-3 text-sm">
              <label className="flex items-center gap-2">
                <input type="checkbox" className="size-3.5 accent-ink" {...form.register('published')} /> Published
              </label>
              <label className="flex items-center gap-2">
                <input type="checkbox" className="size-3.5 accent-ink" {...form.register('featured')} /> Featured
              </label>
              <label className="flex items-center gap-2">
                <input type="checkbox" className="size-3.5 accent-ink" {...form.register('best_seller')} /> Best seller
              </label>
            </div>
          </Panel>

          <Panel title="Images">
            <label className="flex cursor-pointer flex-col items-center justify-center gap-2 border border-dashed border-line py-8 text-center text-xs text-muted hover:border-ink">
              <Upload className="size-4" />
              Choose images (JPEG, PNG, WebP)
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                className="sr-only"
                onChange={(event) => setImages(Array.from(event.target.files ?? []))}
              />
            </label>
            {images.length ? (
              <p className="mt-2 text-xs text-muted">
                {images.length} new {images.length === 1 ? 'image' : 'images'} selected.
              </p>
            ) : null}
            {existingImages.length ? (
              <div className="mt-4 grid grid-cols-3 gap-2">
                {existingImages.map((url, index) => (
                  <div key={url} className="aspect-[3/4] overflow-hidden bg-line/30">
                    <img src={url} alt={`Product image ${index + 1}`} className="h-full w-full object-cover" />
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-3 text-xs text-muted">No images uploaded yet.</p>
            )}
            <p className="mt-3 text-[10px] leading-relaxed text-muted">
              New uploads are appended to existing imagery. To remove an image, use the PocketBase
              dashboard or delete and re-upload.
            </p>
          </Panel>

          <Panel title="Search engines">
            <div className="space-y-4">
              <Input label="SEO title" {...form.register('seo_title')} error={form.formState.errors.seo_title?.message} />
              <Textarea label="SEO description" {...form.register('seo_description')} error={form.formState.errors.seo_description?.message} />
            </div>
          </Panel>

          <div className="flex flex-wrap gap-3">
            <Button type="submit" loading={save.isPending}>
              {isEdit ? 'Save changes' : 'Create product'}
            </Button>
            <Link to="/admin/products" className="inline-flex h-11 items-center border border-ink/25 px-6 text-[11px] uppercase tracking-[0.16em]">
              Cancel
            </Link>
          </div>
          {isEdit && product.data ? (
            <div className="flex flex-wrap gap-2 text-xs text-muted">
              <Badge tone={product.data.published ? 'success' : 'neutral'}>
                {product.data.published ? 'Published' : 'Draft'}
              </Badge>
              <Badge tone={product.data.stock <= 4 ? 'danger' : 'neutral'}>{product.data.stock} in stock</Badge>
            </div>
          ) : null}
        </div>
      </form>
    </>
  );
}
