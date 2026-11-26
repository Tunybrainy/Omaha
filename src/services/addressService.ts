import { http } from '@/lib/http';
import type { Address } from '@/types/models';

export type AddressInput = Omit<Address, 'id' | 'created' | 'updated' | 'user' | 'collectionId' | 'collectionName'>;

export const addressService = {
  async list(): Promise<Address[]> {
    const response = await http.get('/collections/addresses/records', {
      params: { perPage: 100, sort: '-is_default,-created' },
    });
    return response.data.items as Address[];
  },

  async create(userId: string, input: AddressInput): Promise<Address> {
    const response = await http.post('/collections/addresses/records', { ...input, user: userId });
    return response.data as Address;
  },

  async update(id: string, input: Partial<AddressInput>): Promise<Address> {
    const response = await http.patch(`/collections/addresses/records/${id}`, input);
    return response.data as Address;
  },

  async remove(id: string): Promise<void> {
    await http.delete(`/collections/addresses/records/${id}`);
  },
};
