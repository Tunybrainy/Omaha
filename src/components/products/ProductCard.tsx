import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import type { Product } from '@/types/models';
import { productImageUrl } from '@/lib/images';
import { cn } from '@/lib/utils';
import { Price, discountPercent } from '@/components/ui/Price';
import { Badge } from '@/components/ui/Badge';
import { useWishlistIds, useToggleWishlist } from '@/features/wishlist/queries';
import { useAuthStore } from '@/stores/auth';
import { toast } from '@/stores/toast';

export function ProductCard({ product, priority = false }: { product: Product; priority?: boolean }) {
  const image = productImageUrl(product, 0, '480x640');
  const compareAt = product.discount_price > 0 ? product.price : undefined;
  const effective = compareAt ? product.discount_price : product.price;
  const off = discountPercent(effective, product.price);
  const { data: wishlistIds } = useWishlistIds();
  const toggle = useToggleWishlist();
  const user = useAuthStore((state) => state.user);
  const wishlisted = wishlistIds?.has(product.id) ?? false;

  const onWishlist = (event: React.MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
    if (!user) {
      toast.info('Sign in to save pieces to your wishlist.');
      return;
    }
    toggle.mutate({ productId: product.id, isWishlisted: wishlisted });
  };

  return (
    <article className="group relative">
      <Link to={`/product/${product.slug}`} className="block focus-visible:outline-offset-4">
        <div className="relative aspect-[3/4] overflow-hidden bg-line/30">
          {image ? (
            <img
              src={image}
              alt={product.name}
              loading={priority ? 'eager' : 'lazy'}
              decoding="async"
              width={480}
              height={640}
              className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-xs uppercase tracking-[0.2em] text-muted">
              Image coming soon
            </div>
          )}
          <div className="absolute left-3 top-3 flex flex-col gap-1.5">
            {off ? <Badge tone="accent">−{off}%</Badge> : null}
            {product.stock <= 0 ? <Badge tone="danger">Sold out</Badge> : null}
          </div>
          <button
            type="button"
            onClick={onWishlist}
            className={cn(
              'absolute right-2.5 top-2.5 flex size-9 items-center justify-center bg-paper/85 text-ink opacity-0 backdrop-blur-sm transition-opacity hover:bg-paper focus-visible:opacity-100 group-hover:opacity-100 sm:opacity-100',
            )}
            aria-label={wishlisted ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
            aria-pressed={wishlisted}
          >
            <Heart className={cn('size-4', wishlisted && 'fill-accent text-accent')} strokeWidth={1.4} />
          </button>
        </div>
      </Link>
      <div className="mt-3 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate text-[13px] font-normal tracking-[0.01em]">
            <Link to={`/product/${product.slug}`}>{product.name}</Link>
          </h3>
          <p className="mt-1 text-[11px] uppercase tracking-[0.12em] text-muted">
            {product.colors?.slice(0, 2).join(' · ') || product.expand?.category?.name}
          </p>
        </div>
        <Price amount={effective} compareAt={compareAt} size="sm" className="shrink-0" />
      </div>
    </article>
  );
}
