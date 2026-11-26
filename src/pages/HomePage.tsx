import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { ArrowRight, Award, Package, Recycle } from 'lucide-react';
import { brand } from '@/config/brand';
import { ABOUT_STORY } from '@/config/content';
import { usePageMeta } from '@/hooks/usePageMeta';
import { useCategories, useProducts, useStoreSettings } from '@/features/products/queries';
import { reviewService } from '@/services/reviewService';
import { ProductGrid } from '@/components/products/ProductGrid';
import { ProductGridSkeleton } from '@/components/ui/Skeleton';
import { SectionHeading } from '@/components/layout/SectionHeading';
import { NewsletterForm } from '@/components/layout/NewsletterForm';
import { RatingStars } from '@/components/ui/RatingStars';
import { buttonClass } from '@/components/ui/Button';
import { formatMoney } from '@/lib/money';

const collections = [
  {
    title: 'Totes & shoulders',
    caption: 'The everyday carryalls',
    image: '/images/collection-shoulder.jpg',
    to: '/shop?category=shoulder-bags',
  },
  {
    title: 'Travel',
    caption: 'For the long way round',
    image: '/images/collection-travel.jpg',
    to: '/shop?category=travel',
  },
  {
    title: 'Small goods',
    caption: 'Quiet everyday luxuries',
    image: '/images/collection-smallgoods.jpg',
    to: '/shop?category=small-goods',
  },
];

export default function HomePage() {
  usePageMeta({
    title: 'Bags made to be kept',
    description: brand.description,
    image: '/images/hero.jpg',
  });

  const bestSellers = useProducts({ bestSeller: true, perPage: 4, sort: 'bestselling' });
  const newArrivals = useProducts({ perPage: 4, sort: 'newest' });
  const categories = useCategories();
  const settings = useStoreSettings();
  const reviews = useQuery({
    queryKey: ['reviews', 'latest'],
    queryFn: () => reviewService.listLatest(3),
  });

  const threshold = settings.data?.free_shipping_threshold ?? 25000000;

  return (
    <>
      <section className="container-page grid items-center gap-10 py-8 lg:grid-cols-[0.95fr_1.05fr] lg:gap-16 lg:py-14">
        <div className="order-2 max-w-xl lg:order-1">
          <p className="eyebrow mb-6">Autumn / Winter 2026</p>
          <h1 className="text-hero text-ink">{brand.tagline}</h1>
          <p className="mt-7 max-w-md text-[15px] leading-relaxed text-muted">
            Bags cut from full-grain leather and natural fibres, made in small batches in Lagos. Designed
            to be carried daily and kept for years.
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-3">
            <Link to="/shop" className={buttonClass('primary', 'lg')}>
              Shop the collection
              <ArrowRight className="size-4" strokeWidth={1.5} />
            </Link>
            <Link to="/about" className={buttonClass('secondary', 'lg')}>
              Our story
            </Link>
          </div>
          <dl className="mt-12 grid max-w-md grid-cols-2 gap-6 border-t border-line pt-6 text-xs text-muted">
            <div>
              <dt className="uppercase tracking-[0.16em]">Delivery</dt>
              <dd className="mt-1 text-ink">
                Complimentary over {formatMoney(threshold)}
              </dd>
            </div>
            <div>
              <dt className="uppercase tracking-[0.16em]">Made in</dt>
              <dd className="mt-1 text-ink">Lagos, Nigeria</dd>
            </div>
          </dl>
        </div>

        <div className="order-1 lg:order-2">
          <div className="relative">
            <div className="aspect-[4/5] overflow-hidden bg-line/40">
              <img
                src="/images/hero.jpg"
                alt="A woman in a camel coat carrying a cognac leather tote"
                className="h-full w-full object-cover"
                width={880}
                height={1184}
                fetchPriority="high"
              />
            </div>
            <div className="absolute bottom-0 left-0 hidden max-w-[220px] bg-bone p-5 sm:block">
              <p className="eyebrow mb-2">The Atelier Tote</p>
              <p className="font-display text-2xl leading-tight">Carried daily. Kept for years.</p>
              <Link
                to="/product/atelier-tote"
                className="mt-3 inline-flex items-center gap-2 text-[10px] uppercase tracking-[0.16em] underline underline-offset-4"
              >
                Discover <ArrowRight className="size-3" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="container-page py-16 lg:py-20">
        <SectionHeading
          eyebrow="The icons"
          title="Most carried"
          action={{ label: 'All best sellers', to: '/shop?sort=bestselling' }}
        />
        {bestSellers.isLoading ? (
          <ProductGridSkeleton count={4} />
        ) : bestSellers.data?.items.length ? (
          <ProductGrid products={bestSellers.data.items} />
        ) : (
          <p className="text-sm text-muted">Our best sellers are being photographed. Check back shortly.</p>
        )}
      </section>

      <section className="container-page pb-16 lg:pb-20">
        <SectionHeading eyebrow="Shop by silhouette" title="Find your shape" />
        <div className="grid gap-4 sm:grid-cols-3">
          {collections.map((collection, index) => (
            <Link key={collection.to} to={collection.to} className="group relative block overflow-hidden">
              <div className={index === 0 ? 'aspect-[3/4]' : 'aspect-[3/4]'}>
                <img
                  src={collection.image}
                  alt={collection.title}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                />
              </div>
              <div className="absolute inset-0 bg-gradient-to-t from-ink/55 via-ink/5 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-5 text-bone">
                <p className="text-[10px] uppercase tracking-[0.18em] text-bone/70">{collection.caption}</p>
                <div className="mt-1 flex items-center justify-between">
                  <h3 className="font-display text-2xl">{collection.title}</h3>
                  <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
                </div>
              </div>
            </Link>
          ))}
        </div>
        {categories.data?.length ? (
          <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-[11px] uppercase tracking-[0.14em] text-muted">
            {categories.data.map((category) => (
              <Link key={category.id} to={`/shop?category=${category.slug}`} className="hover:text-ink">
                {category.name}
              </Link>
            ))}
          </div>
        ) : null}
      </section>

      <section className="container-page py-16 lg:py-20">
        <SectionHeading
          eyebrow="Just arrived"
          title="New this season"
          action={{ label: 'See everything new', to: '/shop?sort=newest' }}
        />
        {newArrivals.isLoading ? (
          <ProductGridSkeleton count={4} />
        ) : newArrivals.data?.items.length ? (
          <ProductGrid products={newArrivals.data.items} />
        ) : (
          <p className="text-sm text-muted">New pieces are on their way.</p>
        )}
      </section>

      <section className="container-page py-10 lg:py-16">
        <div className="relative overflow-hidden bg-ink text-bone">
          <img
            src="/images/editorial.jpg"
            alt="Leather bags arranged on travertine plinths"
            loading="lazy"
            className="h-[420px] w-full object-cover opacity-80 lg:h-[520px]"
          />
          <div className="absolute inset-0 flex items-end bg-gradient-to-t from-ink/85 via-ink/25 to-transparent p-6 lg:p-12">
            <div className="max-w-lg">
              <p className="eyebrow mb-3 text-bone/60">The travel edit</p>
              <h2 className="text-h2">Pack once. Go further.</h2>
              <p className="mt-3 text-sm text-bone/75">
                Coated canvas, vegetable-tanned leather trim, and a base that takes the wear. Made for
                the long way round.
              </p>
              <Link to="/shop?category=travel" className={buttonClass('secondary', 'md', 'mt-6 border-bone/40 text-bone hover:border-bone')}>
                Shop travel
                <ArrowRight className="size-4" strokeWidth={1.5} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="container-page py-16 lg:py-24">
        <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:gap-20">
          <div>
            <p className="eyebrow mb-5">{ABOUT_STORY.eyebrow}</p>
            <h2 className="text-h2 max-w-sm">{ABOUT_STORY.title}</h2>
            <div className="mt-6 space-y-4 text-sm leading-relaxed text-muted">
              {ABOUT_STORY.paragraphs.slice(0, 2).map((paragraph) => (
                <p key={paragraph.slice(0, 24)}>{paragraph}</p>
              ))}
            </div>
            <Link to="/about" className="mt-7 inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.16em] underline underline-offset-4">
              Read the full story <ArrowRight className="size-3.5" />
            </Link>
          </div>
          <dl className="grid gap-8 sm:grid-cols-3 lg:pt-10">
            {ABOUT_STORY.values.map((value, index) => (
              <div key={value.title} className="border-t border-line pt-5">
                <dt className="mb-6 text-muted" aria-hidden="true">
                  {index === 0 ? <Package className="size-5" strokeWidth={1.25} /> : null}
                  {index === 1 ? <Award className="size-5" strokeWidth={1.25} /> : null}
                  {index === 2 ? <Recycle className="size-5" strokeWidth={1.25} /> : null}
                </dt>
                <dt className="font-display text-xl">{value.title}</dt>
                <dd className="mt-2 text-sm leading-relaxed text-muted">{value.body}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {reviews.data?.length ? (
        <section className="border-y border-line bg-paper py-16 lg:py-20">
          <div className="container-page">
            <div className="mb-10 flex flex-col gap-2 text-center">
              <p className="eyebrow">In their words</p>
              <h2 className="text-h2">Carried, tested, kept</h2>
            </div>
            <div className="grid gap-6 md:grid-cols-3">
              {reviews.data.map((review) => (
                <figure key={review.id} className="border border-line bg-bone p-6">
                  <RatingStars rating={review.rating} />
                  {review.title ? <h3 className="mt-4 font-display text-xl">{review.title}</h3> : null}
                  <blockquote className="mt-3 text-sm leading-relaxed text-muted">
                    “{review.content}”
                  </blockquote>
                  <figcaption className="mt-5 text-[10px] uppercase tracking-[0.16em] text-muted">
                    {review.author_name || 'Customer'}
                    {review.verified_purchase ? ' · Verified purchase' : ''}
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      <section className="bg-ink py-16 text-bone lg:py-20">
        <div className="container-page grid gap-8 md:grid-cols-2 md:items-center">
          <div>
            <p className="eyebrow mb-3 text-bone/60">The occasional letter</p>
            <h2 className="text-h2 max-w-md">Notes from the atelier, a few times a year.</h2>
            <p className="mt-3 max-w-md text-sm text-bone/70">
              New pieces, small restocks and the occasional story about how something was made.
            </p>
          </div>
          <NewsletterForm tone="dark" className="md:justify-self-end md:w-full md:max-w-sm" />
        </div>
      </section>
    </>
  );
}
