import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '@/lib/query-keys';
import { categoryService } from '@/services/categoryService';
import { productService } from '@/services/productService';
import { settingsService } from '@/services/settingsService';
import type { ProductQuery } from '@/types/api';

export function useProducts(query: ProductQuery) {
  return useQuery({
    queryKey: queryKeys.products.list(query),
    queryFn: () => productService.list(query),
    placeholderData: (previous) => previous,
  });
}

export function useProduct(slug: string | undefined) {
  return useQuery({
    queryKey: queryKeys.products.detail(slug ?? ''),
    queryFn: () => productService.getBySlug(slug as string),
    enabled: Boolean(slug),
  });
}

export function useProductVariants(productId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.products.variants(productId ?? ''),
    queryFn: () => productService.variants(productId as string),
    enabled: Boolean(productId),
  });
}

export function useRelatedProducts(productId: string | undefined, categoryId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.products.related(productId ?? '', categoryId ?? ''),
    queryFn: () => productService.related(productId as string, categoryId as string),
    enabled: Boolean(productId && categoryId),
  });
}

export function useProductsBySlugs(slugs: string[]) {
  return useQuery({
    queryKey: ['products', 'by-slugs', slugs],
    queryFn: () => productService.listBySlugs(slugs),
    enabled: slugs.length > 0,
  });
}

export function useProductFacets() {
  return useQuery({
    queryKey: queryKeys.products.facets,
    queryFn: () => productService.facets(),
    staleTime: 5 * 60 * 1000,
  });
}

export function useCategories() {
  return useQuery({
    queryKey: queryKeys.categories,
    queryFn: () => categoryService.list(),
    staleTime: 5 * 60 * 1000,
  });
}

export function useStoreSettings() {
  return useQuery({
    queryKey: queryKeys.settings,
    queryFn: () => settingsService.get(),
    staleTime: 5 * 60 * 1000,
  });
}
