import { http } from '@/lib/http';
import type { StoreSettings } from '@/types/models';

export const DEFAULT_SETTINGS: Pick<
  StoreSettings,
  'shipping_fee' | 'free_shipping_threshold' | 'tax_rate' | 'low_stock_threshold' | 'announcement' | 'support_email'
> = {
  shipping_fee: 350000,
  free_shipping_threshold: 25000000,
  tax_rate: 0,
  low_stock_threshold: 4,
  announcement: '',
  support_email: '',
};

export const settingsService = {
  async get(): Promise<StoreSettings | null> {
    const response = await http.get('/collections/store_settings/records', {
      params: { perPage: 1 },
    });
    return (response.data.items?.[0] as StoreSettings) ?? null;
  },
};
