import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Check, X } from 'lucide-react';
import { useAdminReviews } from '@/features/admin/queries';
import { adminService } from '@/services/adminService';
import { formatDate } from '@/lib/dates';
import { errorMessage } from '@/lib/errors';
import { toast } from '@/stores/toast';
import { AdminPageHeader, Panel } from '@/components/admin/AdminUI';
import { Badge, statusTone } from '@/components/ui/Badge';
import { RatingStars } from '@/components/ui/RatingStars';
import { Spinner } from '@/components/ui/Spinner';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/utils';
import type { Review } from '@/types/models';

const TABS = ['pending', 'approved', 'rejected', 'all'] as const;

export default function AdminReviewsPage() {
  const [tab, setTab] = useState<(typeof TABS)[number]>('pending');
  const reviews = useAdminReviews(tab);
  const queryClient = useQueryClient();

  const moderate = useMutation({
    mutationFn: ({ id, status }: { id: string; status: Review['status'] }) =>
      adminService.moderateReview(id, status),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin', 'reviews'] });
      toast.success('Review updated.');
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  return (
    <>
      <AdminPageHeader
        eyebrow="Community"
        title="Reviews"
        description="New reviews are held for moderation before appearing on product pages."
      />

      <div className="mb-5 flex flex-wrap gap-2">
        {TABS.map((entry) => (
          <button
            key={entry}
            type="button"
            onClick={() => setTab(entry)}
            className={cn(
              'border px-3 py-1.5 text-[10px] uppercase tracking-[0.12em]',
              tab === entry ? 'border-ink bg-ink text-bone' : 'border-line text-muted hover:border-ink',
            )}
          >
            {entry}
          </button>
        ))}
      </div>

      <div className="space-y-4">
        {reviews.isLoading ? (
          <Spinner />
        ) : reviews.data?.length ? (
          reviews.data.map((review) => (
            <Panel key={review.id}>
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <RatingStars rating={review.rating} />
                    <Badge tone={statusTone(review.status)}>{review.status}</Badge>
                    {review.verified_purchase ? <Badge tone="success">Verified purchase</Badge> : null}
                  </div>
                  {review.title ? <h2 className="mt-2 font-display text-xl">{review.title}</h2> : null}
                  <p className="mt-1 text-sm text-muted">{review.content}</p>
                  <p className="mt-2 text-[10px] uppercase tracking-[0.12em] text-muted">
                    {review.author_name || review.expand?.user?.name || 'Customer'} ·{' '}
                    {review.expand?.product?.name || 'Product'} · {formatDate(review.created)}
                  </p>
                </div>
                <div className="flex shrink-0 gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => moderate.mutate({ id: review.id, status: 'approved' })}
                    disabled={review.status === 'approved'}
                  >
                    <Check className="size-3.5" /> Approve
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => moderate.mutate({ id: review.id, status: 'rejected' })}
                    disabled={review.status === 'rejected'}
                  >
                    <X className="size-3.5" /> Reject
                  </Button>
                </div>
              </div>
            </Panel>
          ))
        ) : (
          <Panel>
            <p className="text-sm text-muted">No reviews in this queue.</p>
          </Panel>
        )}
      </div>
    </>
  );
}
