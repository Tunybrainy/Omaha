import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/lib/query-keys';
import { addressService, type AddressInput } from '@/services/addressService';
import { useAuthStore } from '@/stores/auth';
import { toast } from '@/stores/toast';

export function useAddresses() {
  const user = useAuthStore((state) => state.user);
  return useQuery({
    queryKey: queryKeys.addresses,
    queryFn: () => addressService.list(),
    enabled: Boolean(user),
  });
}

export function useSaveAddress() {
  const queryClient = useQueryClient();
  const user = useAuthStore((state) => state.user);

  return useMutation({
    mutationFn: async ({ id, input }: { id?: string; input: AddressInput }) => {
      if (!user) throw new Error('Please sign in.');
      if (id) return addressService.update(id, input);
      return addressService.create(user.id, input);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.addresses });
      toast.success('Address saved.');
    },
    onError: (error: Error) => toast.error(error.message),
  });
}

export function useDeleteAddress() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => addressService.remove(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.addresses });
      toast.success('Address removed.');
    },
    onError: (error: Error) => toast.error(error.message),
  });
}
