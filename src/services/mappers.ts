import type { Paginated } from '@/types/api';

export function escapeFilter(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

export function toPaginated<T>(payload: {
  page: number;
  perPage: number;
  totalItems: number;
  totalPages: number;
  items: T[];
}): Paginated<T> {
  return {
    page: payload.page,
    perPage: payload.perPage,
    totalItems: payload.totalItems,
    totalPages: payload.totalPages,
    items: payload.items,
  };
}
