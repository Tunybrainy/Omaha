import { Link } from 'react-router-dom';
import { usePageMeta } from '@/hooks/usePageMeta';
import { ABOUT_STORY } from '@/config/content';
import { brand } from '@/config/brand';
import { buttonClass } from '@/components/ui/Button';

export default function AboutPage() {
  usePageMeta({
    title: 'About the atelier',
    description: brand.description,
    image: '/images/editorial.jpg',
  });

  return (
    <>
      <section className="container-page grid gap-10 py-12 lg:grid-cols-2 lg:items-center lg:gap-16 lg:py-20">
        <div>
          <p className="eyebrow mb-5">{ABOUT_STORY.eyebrow}</p>
          <h1 className="text-hero">{ABOUT_STORY.title}</h1>
          <div className="mt-7 space-y-4 text-sm leading-relaxed text-muted">
            {ABOUT_STORY.paragraphs.map((paragraph) => (
              <p key={paragraph.slice(0, 24)}>{paragraph}</p>
            ))}
          </div>
          <Link to="/shop" className={buttonClass('primary', 'lg', 'mt-8')}>
            Explore the collection
          </Link>
        </div>
        <div className="aspect-[4/5] overflow-hidden bg-line/30">
          <img
            src="/images/editorial.jpg"
            alt="OMAHA bags on travertine plinths"
            className="h-full w-full object-cover"
            width={1392}
            height={752}
          />
        </div>
      </section>

      <section className="border-y border-line bg-paper py-14">
        <div className="container-page grid gap-10 sm:grid-cols-3">
          {ABOUT_STORY.values.map((value) => (
            <div key={value.title}>
              <h2 className="font-display text-2xl">{value.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted">{value.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="container-page py-16">
        <div className="grid gap-10 lg:grid-cols-2">
          <div>
            <p className="eyebrow mb-4">Visit</p>
            <h2 className="text-h2">The studio</h2>
            <address className="mt-5 space-y-1 text-sm not-italic text-muted">
              {brand.contact.addressLines.map((line) => (
                <p key={line}>{line}</p>
              ))}
            </address>
            <p className="mt-3 text-sm text-muted">{brand.contact.hours}</p>
            <p className="mt-3 text-sm text-muted">By appointment — write to {brand.contact.email}.</p>
          </div>
          <div className="border border-line bg-paper p-6">
            <p className="eyebrow mb-3">Our promise</p>
            <p className="font-display text-2xl leading-snug">
              If a seam fails, send it back. We repair our leather pieces for the life of the bag.
            </p>
            <p className="mt-4 text-sm text-muted">
              Write to {brand.contact.ordersEmail} with photographs and we will advise on repair or
              restoration.
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
