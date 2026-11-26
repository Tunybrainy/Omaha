import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/lib/query-keys';
import { wishlistService } from '@/services/wishlistService';
import { useAuthStore } from '@/stores/auth';
import { toast } from '@/stores/toast';

export function useWishlist() {
  const user = useAuthStore((state) => state.user);
  return useQuery({
    queryKey: queryKeys.wishlist,
    queryFn: () => wishlistService.list(),
    enabled: Boolean(user),
  });
}

export function useWishlistIds() {
  const user = useAuthStore((state) => state.user);
  return useQuery({
    queryKey: [...queryKeys.wishlist, 'ids'],
    queryFn: () => wishlistService.ids(),
    enabled: Boolean(user),
  });
}

export function useToggleWishlist() {
  const queryClient = useQueryClient();
  const user = useAuthStore((state) => state.user);

  return useMutation({
    mutationFn: async ({ productId, isWishlisted }: { productId: string; isWishlisted: boolean }) => {
      if (!user) throw new Error('Please sign in to save pieces to your wishlist.');
      if (isWishlisted) {
        await wishlistService.removeByProduct(user.id, productId);
        return false;
      }
      await wishlistService.add(user.id, productId);
      return true;
    },
    onSuccess: (added) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.wishlist });
      toast.success(added ? 'Saved to your wishlist.' : 'Removed from your wishlist.');
    },
    onError: (error: Error) => toast.error(error.message),
  });
}
