import { http } from '@/lib/http';
import { escapeFilter } from './mappers';
import type {
  CheckoutPayment,
  CheckoutPayload,
  CheckoutQuote,
  CheckoutResult,
  VerifyPaymentResult,
} from '@/types/api';
import type { Order, OrderItem } from '@/types/models';

export const orderService = {
  async quote(payload: { items: CheckoutPayload['items']; couponCode?: string }): Promise<CheckoutQuote> {
    const response = await http.post('/omaha/quote', payload);
    return response.data as CheckoutQuote;
  },

  async checkout(payload: CheckoutPayload): Promise<CheckoutResult> {
    const response = await http.post('/omaha/checkout', payload);
    return response.data as CheckoutResult;
  },

  async verifyPayment(reference: string): Promise<VerifyPaymentResult> {
    const response = await http.post('/omaha/payments/verify', { reference });
    return response.data as VerifyPaymentResult;
  },

  async retryPayment(orderNumber: string, email: string): Promise<CheckoutPayment> {
    const response = await http.post('/omaha/payments/initialize', { orderNumber, email });
    return response.data as CheckoutPayment;
  },

  async lookup(orderNumber: string, email: string): Promise<{ order: Order; items: OrderItem[] }> {
    const response = await http.get('/omaha/orders/lookup', {
      params: { number: orderNumber, email },
    });
    return response.data as { order: Order; items: OrderItem[] };
  },

  async listMine(): Promise<Order[]> {
    const response = await http.get('/collections/orders/records', {
      params: { perPage: 100, sort: '-created' },
    });
    return response.data.items as Order[];
  },

  async getMine(id: string): Promise<{ order: Order; items: OrderItem[] } | null> {
    try {
      const orderResponse = await http.get(`/collections/orders/records/${id}`);
      const itemsResponse = await http.get('/collections/order_items/records', {
        params: { perPage: 100, filter: `order = "${escapeFilter(id)}"` },
      });
      return { order: orderResponse.data as Order, items: itemsResponse.data.items as OrderItem[] };
    } catch {
      return null;
    }
  },

  async getMineByNumber(number: string): Promise<{ order: Order; items: OrderItem[] } | null> {
    const response = await http.get('/collections/orders/records', {
      params: { perPage: 1, filter: `order_number = "${escapeFilter(number)}"` },
    });
    const order = response.data.items?.[0] as Order | undefined;
    if (!order) return null;
    const itemsResponse = await http.get('/collections/order_items/records', {
      params: { perPage: 100, filter: `order = "${escapeFilter(order.id)}"` },
    });
    return { order, items: itemsResponse.data.items as OrderItem[] };
  },
};
