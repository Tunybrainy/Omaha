import { useParams } from 'react-router-dom';
import { usePageMeta } from '@/hooks/usePageMeta';
import { POLICIES } from '@/config/content';
import { PageHeader } from '@/components/layout/PageHeader';
import NotFoundPage from './NotFoundPage';

export default function PolicyPage() {
  const { policy } = useParams<{ policy: string }>();
  const content = POLICIES.find((entry) => entry.slug === policy);

  usePageMeta({ title: content?.title ?? 'Information' });

  if (!content) return <NotFoundPage />;

  return (
    <>
      <PageHeader eyebrow={content.eyebrow} title={content.title} description={content.introduction} />
      <div className="container-page max-w-3xl py-12 lg:py-16">
        <div className="space-y-10">
          {content.sections.map((section) => (
            <section key={section.heading}>
              <h2 className="font-display text-2xl">{section.heading}</h2>
              <div className="mt-3 space-y-3 text-sm leading-relaxed text-muted">
                {section.body.map((paragraph) => (
                  <p key={paragraph.slice(0, 32)}>{paragraph}</p>
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>
    </>
  );
}
