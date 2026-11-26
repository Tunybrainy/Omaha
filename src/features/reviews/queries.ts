import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/lib/query-keys';
import { reviewService } from '@/services/reviewService';
import { useAuthStore } from '@/stores/auth';
import { toast } from '@/stores/toast';

export function useProductReviews(productId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.reviews(productId ?? ''),
    queryFn: () => reviewService.listByProduct(productId as string),
    enabled: Boolean(productId),
  });
}

export function useCreateReview(productId: string) {
  const queryClient = useQueryClient();
  const user = useAuthStore((state) => state.user);

  return useMutation({
    mutationFn: async (input: { rating: number; title: string; content: string }) => {
      if (!user) throw new Error('Please sign in to write a review.');
      return reviewService.create({
        userId: user.id,
        productId,
        rating: input.rating,
        title: input.title,
        content: input.content,
        authorName: user.name || user.email,
      });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.reviews(productId) });
      toast.success('Thank you — your review is awaiting moderation.');
    },
    onError: (error: Error) => toast.error(error.message),
  });
}
