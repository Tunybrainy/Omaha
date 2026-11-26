import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useAdminCategories } from '@/features/admin/queries';
import { adminService } from '@/services/adminService';
import { categorySchema } from '@/lib/validations';
import { queryKeys } from '@/lib/query-keys';
import { errorMessage } from '@/lib/errors';
import { toast } from '@/stores/toast';
import { slugify } from '@/lib/utils';
import { categoryImageUrl } from '@/lib/images';
import { AdminPageHeader, Panel, Td, Th } from '@/components/admin/AdminUI';
import { Button } from '@/components/ui/Button';
import { Input, Textarea } from '@/components/ui/Field';
import { Spinner } from '@/components/ui/Spinner';
import type { Category } from '@/types/models';

type Values = z.infer<typeof categorySchema>;

export default function AdminCategoriesPage() {
  const categories = useAdminCategories();
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<Category | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [image, setImage] = useState<File | null>(null);
  const [slugTouched, setSlugTouched] = useState(false);

  const form = useForm<Values>({
    resolver: zodResolver(categorySchema),
    defaultValues: { name: '', slug: '', description: '', featured: false, sort_order: 0 },
  });

  const open = (category: Category | null) => {
    setEditing(category);
    setImage(null);
    setSlugTouched(Boolean(category));
    form.reset(
      category
        ? {
            name: category.name,
            slug: category.slug,
            description: category.description || '',
            featured: category.featured,
            sort_order: category.sort_order,
          }
        : { name: '', slug: '', description: '', featured: false, sort_order: 0 },
    );
    setFormOpen(true);
  };

  const save = useMutation({
    mutationFn: async (values: Values) => {
      const data = new FormData();
      data.append('name', values.name);
      data.append('slug', values.slug);
      data.append('description', values.description);
      data.append('featured', String(values.featured));
      data.append('sort_order', String(values.sort_order));
      if (image) data.append('image', image, image.name);
      return editing ? adminService.updateCategory(editing.id, data) : adminService.createCategory(data);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.admin.categories });
      void queryClient.invalidateQueries({ queryKey: queryKeys.categories });
      toast.success(editing ? 'Category updated.' : 'Category created.');
      setFormOpen(false);
      setEditing(null);
    },
    onError: (error) => toast.error(errorMessage(error, 'We could not save this category.')),
  });

  const remove = useMutation({
    mutationFn: (id: string) => adminService.deleteCategory(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.admin.categories });
      void queryClient.invalidateQueries({ queryKey: queryKeys.categories });
      toast.success('Category deleted.');
    },
    onError: (error) =>
      toast.error(
        errorMessage(error, 'This category still has products. Move them to another category first.'),
      ),
  });

  return (
    <>
      <AdminPageHeader
        eyebrow="Catalogue"
        title="Categories"
        description="Organise the store’s navigation and filters."
        action={
          <Button size="sm" onClick={() => open(null)}>
            <Plus className="size-3.5" /> New category
          </Button>
        }
      />

      <Panel>
        {categories.isLoading ? (
          <Spinner />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px]">
              <thead>
                <tr>
                  <Th>Category</Th>
                  <Th>Slug</Th>
                  <Th>Featured</Th>
                  <Th>Order</Th>
                  <Th className="text-right">Actions</Th>
                </tr>
              </thead>
              <tbody>
                {categories.data?.map((category) => {
                  const imageUrl = categoryImageUrl(category);
                  return (
                    <tr key={category.id}>
                      <Td>
                        <div className="flex items-center gap-3">
                          <div className="size-10 shrink-0 overflow-hidden bg-line/30">
                            {imageUrl ? <img src={imageUrl} alt="" className="h-full w-full object-cover" /> : null}
                          </div>
                          <div>
                            <p>{category.name}</p>
                            <p className="max-w-xs truncate text-xs text-muted">{category.description}</p>
                          </div>
                        </div>
                      </Td>
                      <Td className="text-xs text-muted">{category.slug}</Td>
                      <Td>{category.featured ? 'Yes' : '—'}</Td>
                      <Td className="tabular-nums">{category.sort_order}</Td>
                      <Td>
                        <div className="flex justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => open(category)}
                            className="flex size-8 items-center justify-center text-muted hover:text-ink"
                            aria-label="Edit category"
                          >
                            <Pencil className="size-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (window.confirm(`Delete “${category.name}”?`)) remove.mutate(category.id);
                            }}
                            className="flex size-8 items-center justify-center text-muted hover:text-danger"
                            aria-label="Delete category"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        </div>
                      </Td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      {formOpen ? (
        <div className="fixed inset-0 z-[80] flex items-start justify-center overflow-y-auto bg-ink/40 p-4 sm:items-center" role="dialog" aria-modal="true" aria-label="Category form">
          <div className="w-full max-w-lg border border-line bg-bone p-6">
            <div className="mb-5 flex items-center justify-between border-b border-line pb-3">
              <h2 className="font-display text-2xl">{editing ? 'Edit category' : 'New category'}</h2>
              <button type="button" onClick={() => setFormOpen(false)} className="text-[10px] uppercase tracking-[0.14em] text-muted">
                Close
              </button>
            </div>
            <form onSubmit={form.handleSubmit((values) => save.mutate(values))} className="space-y-4" noValidate>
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
                required
              />
              <Textarea label="Description" {...form.register('description')} error={form.formState.errors.description?.message} />
              <div className="grid grid-cols-2 gap-4">
                <Input label="Sort order" type="number" {...form.register('sort_order', { valueAsNumber: true })} error={form.formState.errors.sort_order?.message} />
                <label className="mt-7 flex items-center gap-2 text-sm">
                  <input type="checkbox" className="size-3.5 accent-ink" {...form.register('featured')} /> Featured
                </label>
              </div>
              <div>
                <label className="field-label" htmlFor="category-image">
                  Image
                </label>
                <input
                  id="category-image"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(event) => setImage(event.target.files?.[0] ?? null)}
                  className="text-xs"
                />
              </div>
              <div className="flex gap-3 pt-2">
                <Button type="submit" loading={save.isPending}>
                  Save category
                </Button>
                <Button type="button" variant="secondary" onClick={() => setFormOpen(false)}>
                  Cancel
                </Button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </>
  );
}
