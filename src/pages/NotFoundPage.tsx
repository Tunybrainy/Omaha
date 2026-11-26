import { Link } from 'react-router-dom';
import { usePageMeta } from '@/hooks/usePageMeta';
import { buttonClass } from '@/components/ui/Button';

export default function NotFoundPage() {
  usePageMeta({ title: 'Page not found' });

  return (
    <div className="flex min-h-[70vh] items-center justify-center px-5 py-20">
      <div className="max-w-md text-center">
        <p className="eyebrow mb-4">404</p>
        <h1 className="text-h1">This page has wandered off.</h1>
        <p className="mt-4 text-sm leading-relaxed text-muted">
          The page you are looking for may have moved, or the link may be out of date. The collection is
          still where you left it.
        </p>
        <div className="mt-8 flex justify-center gap-3">
          <Link to="/shop" className={buttonClass('primary')}>
            Shop the collection
          </Link>
          <Link to="/" className={buttonClass('secondary')}>
            Home
          </Link>
        </div>
      </div>
    </div>
  );
}
