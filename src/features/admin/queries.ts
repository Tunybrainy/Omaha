import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '@/lib/query-keys';
import { adminService, type AdminListQuery } from '@/services/adminService';

export function useAdminStats() {
  return useQuery({ queryKey: queryKeys.admin.stats, queryFn: () => adminService.stats() });
}

export function useAdminProducts(query: AdminListQuery) {
  return useQuery({
    queryKey: queryKeys.admin.products(query),
    queryFn: () => adminService.listProducts(query),
    placeholderData: (previous) => previous,
  });
}

export function useAdminProduct(id: string | undefined) {
  return useQuery({
    queryKey: queryKeys.admin.product(id ?? ''),
    queryFn: () => adminService.getProduct(id as string),
    enabled: Boolean(id),
  });
}

export function useAdminCategories() {
  return useQuery({ queryKey: queryKeys.admin.categories, queryFn: () => adminService.listCategories() });
}

export function useAdminOrders(query: AdminListQuery & { paymentStatus?: string }) {
  return useQuery({
    queryKey: queryKeys.admin.orders(query),
    queryFn: () => adminService.listOrders(query),
    placeholderData: (previous) => previous,
  });
}

export function useAdminOrder(id: string | undefined) {
  return useQuery({
    queryKey: queryKeys.admin.order(id ?? ''),
    queryFn: () => adminService.getOrder(id as string),
    enabled: Boolean(id),
  });
}

export function useAdminCustomers(query: AdminListQuery) {
  return useQuery({
    queryKey: queryKeys.admin.customers(query),
    queryFn: () => adminService.listCustomers(query),
    placeholderData: (previous) => previous,
  });
}

export function useAdminCoupons() {
  return useQuery({ queryKey: queryKeys.admin.coupons, queryFn: () => adminService.listCoupons() });
}

export function useAdminReviews(status = 'all') {
  return useQuery({
    queryKey: [...queryKeys.admin.reviews, status],
    queryFn: () => adminService.listReviews(status),
  });
}

export function useAdminInventoryLogs() {
  return useQuery({ queryKey: queryKeys.admin.logs, queryFn: () => adminService.inventoryLogs() });
}

export function useAdminSettings() {
  return useQuery({
    queryKey: [...queryKeys.admin.stats, 'settings'],
    queryFn: () => adminService.getSettings(),
  });
}
