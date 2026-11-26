import { Link } from 'react-router-dom';
import { Heart, ShoppingBag, X } from 'lucide-react';
import { usePageMeta } from '@/hooks/usePageMeta';
import { useWishlist, useToggleWishlist } from '@/features/wishlist/queries';
import { useProductVariants } from '@/features/products/queries';
import { productImageUrl } from '@/lib/images';
import { formatMoney } from '@/lib/money';
import { useCartStore } from '@/stores/cart';
import { toast } from '@/stores/toast';
import { PageHeader } from '@/components/layout/PageHeader';
import { Spinner } from '@/components/ui/Spinner';
import { EmptyState } from '@/components/ui/States';
import { buttonClass, Button } from '@/components/ui/Button';
import type { Product } from '@/types/models';

export default function WishlistPage() {
  usePageMeta({ title: 'Wishlist' });
  const wishlist = useWishlist();

  return (
    <>
      <PageHeader
        eyebrow="Saved pieces"
        title="Wishlist"
        description="The pieces you are thinking about. We will keep them here."
      />
      <div className="container-page py-10 lg:py-14">
        {wishlist.isLoading ? (
          <Spinner />
        ) : wishlist.data?.length ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {wishlist.data.map((item) => {
              const product = item.expand?.product;
              if (!product) {
                return (
                  <div key={item.id} className="border border-line bg-paper p-5">
                    <p className="text-sm">This piece is no longer available.</p>
                    <RemoveButton productId={item.product} isWishlisted />
                  </div>
                );
              }
              return <WishlistCard key={item.id} product={product} />;
            })}
          </div>
        ) : (
          <EmptyState
            title="Nothing saved yet"
            description="Tap the heart on any piece to keep it here for later."
            icon={<Heart className="size-8" strokeWidth={1.25} />}
            action={
              <Link to="/shop" className={buttonClass('primary')}>
                Browse the collection
              </Link>
            }
          />
        )}
      </div>
    </>
  );
}

function WishlistCard({ product }: { product: Product }) {
  const variants = useProductVariants(product.id);
  const addToCart = useCartStore((state) => state.add);
  const image = productImageUrl(product, 0, '480x640');
  const price =
    product.discount_price > 0 && product.discount_price < product.price
      ? product.discount_price
      : product.price;

  const add = () => {
    const variant = variants.data?.find((entry) => entry.stock > 0);
    if (!variant && (variants.data?.length ?? 0) > 0) {
      toast.error('This piece is sold out in every option.');
      return;
    }
    const stock = variant ? variant.stock : product.stock;
    if (stock <= 0) {
      toast.error('This piece is sold out.');
      return;
    }
    addToCart({
      productId: product.id,
      variantId: variant?.id ?? null,
      quantity: 1,
      snapshot: {
        name: product.name,
        slug: product.slug,
        image,
        unitPrice: variant?.price_override || price,
        maxQuantity: stock,
        variantLabel: variant ? [variant.color, variant.size].filter(Boolean).join(' · ') : '',
      },
    });
    toast.success(`${product.name} added to your bag.`);
  };

  return (
    <article className="group border border-line bg-paper">
      <Link to={`/product/${product.slug}`} className="block">
        <div className="relative aspect-[3/4] overflow-hidden bg-line/30">
          {image ? (
            <img src={image} alt={product.name} className="h-full w-full object-cover" loading="lazy" />
          ) : null}
          <RemoveButton productId={product.id} isWishlisted className="absolute right-2 top-2 bg-paper" />
        </div>
      </Link>
      <div className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-sm">{product.name}</h2>
            <p className="mt-1 text-[11px] uppercase tracking-[0.12em] text-muted">
              {product.colors?.join(' · ')}
            </p>
          </div>
          <span className="text-sm tabular-nums">{formatMoney(price)}</span>
        </div>
        <p className="mt-2 text-xs text-muted">
          {product.stock > 0 ? 'In stock' : 'Currently sold out'}
        </p>
        <div className="mt-4 flex gap-2">
          <Button size="sm" className="flex-1" onClick={add} disabled={product.stock <= 0}>
            <ShoppingBag className="size-3.5" /> Add to bag
          </Button>
          <Link to={`/product/${product.slug}`} className={buttonClass('secondary', 'sm')}>
            View
          </Link>
        </div>
      </div>
    </article>
  );
}

function RemoveButton({
  productId,
  isWishlisted,
  className = '',
}: {
  productId: string;
  isWishlisted: boolean;
  className?: string;
}) {
  const toggle = useToggleWishlist();
  return (
    <button
      type="button"
      onClick={() => toggle.mutate({ productId, isWishlisted })}
      className={`flex size-9 items-center justify-center text-ink transition-colors hover:text-danger ${className}`}
      aria-label="Remove from wishlist"
    >
      <X className="size-4" />
    </button>
  );
}
