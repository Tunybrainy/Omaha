import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Heart, Minus, Plus, ShieldCheck, Truck, Undo2 } from 'lucide-react';
import { usePageMeta } from '@/hooks/usePageMeta';
import { useRecentlyViewed } from '@/hooks/useRecentlyViewed';
import {
  useProduct,
  useProductVariants,
  useProductsBySlugs,
  useRelatedProducts,
} from '@/features/products/queries';
import { useProductReviews, useCreateReview } from '@/features/reviews/queries';
import { useWishlistIds, useToggleWishlist } from '@/features/wishlist/queries';
import { useAuthStore } from '@/stores/auth';
import { useCartStore } from '@/stores/cart';
import { toast } from '@/stores/toast';
import { productImageUrl } from '@/lib/images';
import { formatMoney } from '@/lib/money';
import { reviewSchema } from '@/lib/validations';
import { ProductGallery } from '@/components/products/ProductGallery';
import { ProductGrid } from '@/components/products/ProductGrid';
import { Price, discountPercent } from '@/components/ui/Price';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { QuantityStepper } from '@/components/ui/QuantityStepper';
import { RatingStars } from '@/components/ui/RatingStars';
import { PageLoader } from '@/components/ui/Spinner';
import { EmptyState, ErrorState } from '@/components/ui/States';
import { Input, Select, Textarea } from '@/components/ui/Field';
import { cn } from '@/lib/utils';
import type { ProductVariant } from '@/types/models';

type ReviewValues = z.infer<typeof reviewSchema>;

function unique(values: (string | undefined)[]): string[] {
  return [...new Set(values.filter((value): value is string => Boolean(value)))];
}

export default function ProductPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const productQuery = useProduct(slug);
  const product = productQuery.data ?? null;

  const variantsQuery = useProductVariants(product?.id);
  const related = useRelatedProducts(product?.id, product?.category);
  const reviewsQuery = useProductReviews(product?.id);
  const { slugs: recentSlugs } = useRecentlyViewed(product?.slug);
  const recent = useProductsBySlugs(recentSlugs);

  const addToCart = useCartStore((state) => state.add);
  const user = useAuthStore((state) => state.user);
  const { data: wishlistIds } = useWishlistIds();
  const toggleWishlist = useToggleWishlist();
  const createReview = useCreateReview(product?.id ?? '');

  const [colorSelection, setColorSelection] = useState<string | null>(null);
  const [sizeSelection, setSizeSelection] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);

  const variants = variantsQuery.data ?? [];
  const colors = useMemo(
    () => (variants.length ? unique(variants.map((variant) => variant.color)) : product?.colors ?? []),
    [variants, product],
  );
  const defaultVariant = useMemo(
    () => variants.find((variant) => variant.stock > 0) ?? variants[0],
    [variants],
  );
  const color = colorSelection ?? defaultVariant?.color ?? product?.colors?.[0] ?? '';
  const sizes = useMemo(
    () =>
      variants.length
        ? unique(
            variants.filter((variant) => !color || variant.color === color).map((variant) => variant.size),
          )
        : product?.sizes ?? [],
    [variants, color, product],
  );
  const defaultSize = variants.find((variant) => variant.color === color)?.size ?? sizes[0] ?? '';
  const size =
    sizeSelection && sizes.includes(sizeSelection) ? sizeSelection : defaultSize;

  const selectedVariant: ProductVariant | undefined = useMemo(() => {
    if (!variants.length) return undefined;
    return (
      variants.find((variant) => variant.color === color && variant.size === size) ??
      variants.find((variant) => variant.color === color) ??
      variants[0]
    );
  }, [variants, color, size]);

  const effectivePrice = selectedVariant?.price_override
    ? selectedVariant.price_override
    : product && product.discount_price > 0 && product.discount_price < product.price
      ? product.discount_price
      : product?.price ?? 0;
  const compareAt = product && effectivePrice < product.price ? product.price : undefined;
  const stock = selectedVariant ? selectedVariant.stock : product?.stock ?? 0;
  const lowStock = stock > 0 && stock <= 5;
  const wishlisted = product ? (wishlistIds?.has(product.id) ?? false) : false;

  usePageMeta({
    title: product?.seo_title || product?.name || 'Product',
    description: product?.seo_description || product?.short_description,
    image: product ? productImageUrl(product, 0, '960x1280') : undefined,
    type: 'product',
  });

  const reviewForm = useForm<ReviewValues>({
    resolver: zodResolver(reviewSchema),
    defaultValues: { rating: 5, title: '', content: '' },
  });

  if (productQuery.isLoading) {
    return <PageLoader label="Loading product" />;
  }

  if (productQuery.isError) {
    return (
      <div className="container-page py-16">
        <ErrorState
          title="We could not load this piece"
          onRetry={() => void productQuery.refetch()}
        />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="container-page py-16">
        <EmptyState
          title="This piece is no longer available"
          description="It may have sold out or been retired from the collection."
          action={
            <Link to="/shop" className="text-[11px] uppercase tracking-[0.16em] underline underline-offset-4">
              Back to the collection
            </Link>
          }
        />
      </div>
    );
  }

  const image = productImageUrl(product, 0, '480x640');
  const variantLabel = [selectedVariant?.color, selectedVariant?.size].filter(Boolean).join(' · ');
  const canAdd = stock > 0 && (!variants.length || Boolean(selectedVariant) || variants.length === 0);

  const onAdd = (goToCheckout = false) => {
    if (!canAdd) return;
    addToCart({
      productId: product.id,
      variantId: selectedVariant?.id ?? null,
      quantity,
      snapshot: {
        name: product.name,
        slug: product.slug,
        image,
        unitPrice: effectivePrice,
        maxQuantity: stock,
        variantLabel,
      },
    });
    toast.success(`${product.name} added to your bag.`);
    if (goToCheckout) navigate('/checkout');
  };

  const onWishlist = () => {
    if (!user) {
      toast.info('Sign in to save pieces to your wishlist.');
      navigate('/login?redirect=' + encodeURIComponent(`/product/${product.slug}`));
      return;
    }
    toggleWishlist.mutate({ productId: product.id, isWishlisted: wishlisted });
  };

  const onReview = (values: ReviewValues) => {
    if (!user) {
      toast.info('Sign in to write a review.');
      navigate('/login?redirect=' + encodeURIComponent(`/product/${product.slug}`));
      return;
    }
    createReview.mutate(
      { rating: values.rating, title: values.title ?? '', content: values.content },
      { onSuccess: () => reviewForm.reset({ rating: 5, title: '', content: '' }) },
    );
  };

  const off = discountPercent(effectivePrice, product.price);
  const ratingCount = reviewsQuery.data?.length ?? 0;
  const ratingAverage = ratingCount
    ? (reviewsQuery.data ?? []).reduce((total, review) => total + review.rating, 0) / ratingCount
    : 0;

  return (
    <div className="container-page py-6 lg:py-10">
      <nav aria-label="Breadcrumb" className="mb-6 text-[10px] uppercase tracking-[0.14em] text-muted">
        <Link to="/" className="hover:text-ink">
          Home
        </Link>
        <span className="mx-2">/</span>
        <Link to="/shop" className="hover:text-ink">
          Shop
        </Link>
        <span className="mx-2">/</span>
        <span className="text-ink">{product.name}</span>
      </nav>

      <div className="grid gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:gap-16">
        <ProductGallery product={product} />

        <div className="lg:sticky lg:top-28 lg:self-start">
          <div className="flex flex-wrap items-center gap-2">
            {product.expand?.category ? (
              <Link
                to={`/shop?category=${product.expand.category.slug}`}
                className="text-[10px] uppercase tracking-[0.16em] text-muted hover:text-ink"
              >
                {product.expand.category.name}
              </Link>
            ) : null}
            {off ? <Badge tone="accent">−{off}%</Badge> : null}
            {product.best_seller ? <Badge>Best seller</Badge> : null}
          </div>

          <h1 className="mt-3 text-h1">{product.name}</h1>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-muted">{product.short_description}</p>

          <div className="mt-5 flex items-center gap-4">
            <Price amount={effectivePrice} compareAt={compareAt} size="lg" />
            {ratingCount ? (
              <a href="#reviews" className="flex items-center gap-2 text-xs text-muted hover:text-ink">
                <RatingStars rating={ratingAverage} count={ratingCount} />
              </a>
            ) : null}
          </div>

          <p className="mt-3 text-xs text-muted">
            {stock > 0
              ? lowStock
                ? `Only ${stock} left in ${variantLabel || 'this colour'}`
                : 'In stock, ready to ship'
              : 'Sold out — join the waitlist by emailing us'}
          </p>

          {colors.length ? (
            <fieldset className="mt-7">
              <legend className="field-label">
                Colour {color ? <span className="ml-1 normal-case tracking-normal text-ink">— {color}</span> : null}
              </legend>
              <div className="flex flex-wrap gap-2">
                {colors.map((entry) => {
                  const variantForColor = variants.find((variant) => variant.color === entry);
                  const soldOut = variants.length > 0 && variantForColor ? variantForColor.stock <= 0 : false;
                  return (
                    <button
                      key={entry}
                      type="button"
                      onClick={() => {
                        setColorSelection(entry);
                        const firstForColor = variants.find(
                          (variant) => variant.color === entry && variant.stock > 0,
                        );
                        setSizeSelection(firstForColor?.size ?? null);
                        setQuantity(1);
                      }}
                      className={cn(
                        'border px-4 py-2 text-xs transition-colors',
                        entry === color ? 'border-ink bg-ink text-bone' : 'border-line text-ink hover:border-ink',
                        soldOut && entry !== color && 'text-muted line-through',
                      )}
                      aria-pressed={entry === color}
                    >
                      {entry}
                    </button>
                  );
                })}
              </div>
            </fieldset>
          ) : null}

          {sizes.length > 1 ? (
            <fieldset className="mt-6">
              <legend className="field-label">Size</legend>
              <div className="flex flex-wrap gap-2">
                {sizes.map((entry) => (
                  <button
                    key={entry}
                    type="button"
                    onClick={() => setSizeSelection(entry)}
                    className={cn(
                      'min-w-14 border px-4 py-2 text-xs transition-colors',
                      entry === size ? 'border-ink bg-ink text-bone' : 'border-line hover:border-ink',
                    )}
                    aria-pressed={entry === size}
                  >
                    {entry}
                  </button>
                ))}
              </div>
            </fieldset>
          ) : null}

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <QuantityStepper value={quantity} max={Math.max(1, stock)} onChange={setQuantity} disabled={stock <= 0} />
            <Button className="min-w-[180px] flex-1" onClick={() => onAdd(false)} disabled={!canAdd}>
              Add to bag
            </Button>
            <button
              type="button"
              onClick={onWishlist}
              className={cn(
                'flex size-11 items-center justify-center border transition-colors',
                wishlisted ? 'border-accent text-accent' : 'border-line text-ink hover:border-ink',
              )}
              aria-label={wishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
              aria-pressed={wishlisted}
            >
              <Heart className={cn('size-4', wishlisted && 'fill-accent')} strokeWidth={1.4} />
            </button>
          </div>
          <Button
            variant="secondary"
            className="mt-3 w-full"
            onClick={() => onAdd(true)}
            disabled={!canAdd}
          >
            Buy it now
          </Button>

          <div className="mt-8 grid grid-cols-3 gap-3 border-y border-line py-5 text-[10px] uppercase tracking-[0.12em] text-muted">
            <span className="flex flex-col items-center gap-2 text-center">
              <Truck className="size-4" strokeWidth={1.3} /> Nationwide delivery
            </span>
            <span className="flex flex-col items-center gap-2 text-center">
              <Undo2 className="size-4" strokeWidth={1.3} /> 14-day returns
            </span>
            <span className="flex flex-col items-center gap-2 text-center">
              <ShieldCheck className="size-4" strokeWidth={1.3} /> Secure payment
            </span>
          </div>

          <details className="group border-b border-line py-4" open>
            <summary className="flex cursor-pointer list-none items-center justify-between text-xs uppercase tracking-[0.14em]">
              Description
              <Minus className="size-3.5 group-open:hidden" />
              <Plus className="size-3.5 hidden group-open:block" />
            </summary>
            <p className="mt-3 text-sm leading-relaxed text-muted">{product.description}</p>
            {product.specifications?.length ? (
              <dl className="mt-4 space-y-2 text-sm">
                {product.specifications.map((spec) => (
                  <div key={spec.label} className="flex justify-between gap-6 border-t border-line/60 pt-2">
                    <dt className="text-muted">{spec.label}</dt>
                    <dd className="text-right">{spec.value}</dd>
                  </div>
                ))}
              </dl>
            ) : null}
          </details>

          <details className="group border-b border-line py-4">
            <summary className="flex cursor-pointer list-none items-center justify-between text-xs uppercase tracking-[0.14em]">
              Delivery & returns
              <Minus className="size-3.5 group-open:hidden" />
              <Plus className="size-3.5 hidden group-open:block" />
            </summary>
            <div className="mt-3 space-y-2 text-sm text-muted">
              <p>
                Lagos delivery in 1–2 working days; the rest of Nigeria in 2–5. Complimentary delivery on
                orders over ₦250,000.
              </p>
              <p>Unused pieces may be returned within 14 days in their original packaging.</p>
              <Link to="/shipping" className="link-underline text-ink">
                Read shipping details
              </Link>
            </div>
          </details>
        </div>
      </div>

      <section id="reviews" className="mt-20 border-t border-line pt-12">
        <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr]">
          <div>
            <p className="eyebrow mb-3">Reviews</p>
            <h2 className="text-h2">Carried by our customers</h2>
            {ratingCount ? (
              <div className="mt-4 flex items-center gap-3">
                <span className="font-display text-4xl">{ratingAverage.toFixed(1)}</span>
                <div>
                  <RatingStars rating={ratingAverage} />
                  <p className="mt-1 text-xs text-muted">{ratingCount} reviews</p>
                </div>
              </div>
            ) : (
              <p className="mt-4 text-sm text-muted">No reviews yet. Be the first to write one.</p>
            )}

            <form onSubmit={reviewForm.handleSubmit(onReview)} className="mt-8 border border-line bg-paper p-5">
              <h3 className="font-display text-xl">Write a review</h3>
              <div className="mt-4 space-y-4">
                <Select
                  label="Rating"
                  {...reviewForm.register('rating', { valueAsNumber: true })}
                  error={reviewForm.formState.errors.rating?.message}
                >
                  <option value={5}>5 — Exceptional</option>
                  <option value={4}>4 — Very good</option>
                  <option value={3}>3 — Good</option>
                  <option value={2}>2 — Fair</option>
                  <option value={1}>1 — Poor</option>
                </Select>
                <Input label="Title (optional)" {...reviewForm.register('title')} error={reviewForm.formState.errors.title?.message} />
                <Textarea
                  label="Your review"
                  {...reviewForm.register('content')}
                  error={reviewForm.formState.errors.content?.message}
                />
              </div>
              <Button type="submit" className="mt-4" loading={createReview.isPending}>
                Submit review
              </Button>
              {!user ? <p className="mt-2 text-xs text-muted">You will be asked to sign in.</p> : null}
            </form>
          </div>

          <div className="space-y-5">
            {reviewsQuery.isLoading ? (
              <p className="text-sm text-muted">Loading reviews…</p>
            ) : reviewsQuery.data?.length ? (
              reviewsQuery.data.map((review) => (
                <article key={review.id} className="border-b border-line pb-5">
                  <div className="flex items-center justify-between gap-4">
                    <RatingStars rating={review.rating} />
                    {review.verified_purchase ? <Badge tone="success">Verified purchase</Badge> : null}
                  </div>
                  {review.title ? <h3 className="mt-3 font-display text-xl">{review.title}</h3> : null}
                  <p className="mt-2 text-sm leading-relaxed text-muted">{review.content}</p>
                  <p className="mt-3 text-[10px] uppercase tracking-[0.14em] text-muted">
                    {review.author_name || 'Customer'}
                  </p>
                </article>
              ))
            ) : (
              <p className="text-sm text-muted">Reviews will appear here once approved.</p>
            )}
          </div>
        </div>
      </section>

      {related.data?.length ? (
        <section className="mt-20">
          <div className="mb-8 flex items-end justify-between border-b border-line pb-5">
            <h2 className="text-h2">You may also like</h2>
            <Link to="/shop" className="text-[11px] uppercase tracking-[0.16em] text-muted hover:text-ink">
              Shop all
            </Link>
          </div>
          <ProductGrid products={related.data} />
        </section>
      ) : null}

      {recent.data?.length ? (
        <section className="mt-20">
          <div className="mb-8 border-b border-line pb-5">
            <h2 className="text-h2">Recently viewed</h2>
          </div>
          <ProductGrid products={recent.data} />
        </section>
      ) : null}

      <p className="mt-10 text-xs text-muted">
        {product.sku ? `SKU ${product.sku} · ` : ''}
        Prices in Naira ({formatMoney(0).replace(/[\d.,\s]/g, '')})
      </p>
    </div>
  );
}
