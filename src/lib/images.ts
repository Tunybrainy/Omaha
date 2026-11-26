import { pb } from './pocketbase';
import type { Product } from '@/types/models';

type FileRecord = { id: string; collectionId: string; collectionName: string };

export function productImageUrl(
  product: Pick<Product, 'images'> & Partial<Pick<Product, 'id' | 'collectionId' | 'collectionName'>>,
  index = 0,
  thumb?: '480x640' | '960x1280',
): string {
  const filename = product.images?.[index];
  if (!filename || !product.id || !product.collectionId || !product.collectionName) return '';
  try {
    return pb.files.getURL(product as FileRecord, filename, thumb ? { thumb } : undefined);
  } catch {
    return '';
  }
}

export function categoryImageUrl(
  category: { image?: string; id?: string; collectionId?: string; collectionName?: string },
  thumb?: string,
): string {
  if (!category.image || !category.id || !category.collectionId || !category.collectionName) return '';
  try {
    return pb.files.getURL(category as FileRecord, category.image, thumb ? { thumb } : undefined);
  } catch {
    return '';
  }
}
