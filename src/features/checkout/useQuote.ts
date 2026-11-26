import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '@/lib/query-keys';
import { orderService } from '@/services/orderService';
import type { CartItem } from '@/types/models';

export function quoteSignature(items: CartItem[], couponCode: string): string {
  return JSON.stringify({
    items: items.map((item) => ({
      productId: item.productId,
      variantId: item.variantId,
      quantity: item.quantity,
    })),
    coupon: couponCode.trim().toUpperCase(),
  });
}

export function useCartQuote(items: CartItem[], couponCode: string) {
  const signature = quoteSignature(items, couponCode);
  return useQuery({
    queryKey: queryKeys.cartQuote(signature),
    queryFn: () =>
      orderService.quote({
        items: items.map((item) => ({
          productId: item.productId,
          variantId: item.variantId,
          quantity: item.quantity,
        })),
        couponCode: couponCode.trim() || undefined,
      }),
    enabled: items.length > 0,
    staleTime: 30 * 1000,
    retry: false,
  });
}
