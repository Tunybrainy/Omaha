import { useMutation, useQuery } from '@tanstack/react-query';
import { queryKeys } from '@/lib/query-keys';
import { orderService } from '@/services/orderService';
import { useAuthStore } from '@/stores/auth';

export function useMyOrders() {
  const user = useAuthStore((state) => state.user);
  return useQuery({
    queryKey: queryKeys.myOrders,
    queryFn: () => orderService.listMine(),
    enabled: Boolean(user),
  });
}

export function useMyOrder(id: string | undefined) {
  const user = useAuthStore((state) => state.user);
  return useQuery({
    queryKey: queryKeys.order(id ?? ''),
    queryFn: () => orderService.getMine(id as string),
    enabled: Boolean(user && id),
  });
}

export function useOrderLookup(number: string | undefined, email: string | undefined) {
  return useQuery({
    queryKey: queryKeys.orderLookup(number ?? '', email ?? ''),
    queryFn: () => orderService.lookup(number as string, email as string),
    enabled: Boolean(number && email),
    retry: false,
  });
}

export function useTrackOrder() {
  return useMutation({
    mutationFn: ({ orderNumber, email }: { orderNumber: string; email: string }) =>
      orderService.lookup(orderNumber, email),
  });
}
