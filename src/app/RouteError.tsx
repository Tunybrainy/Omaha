import { Link, isRouteErrorResponse, useRouteError } from 'react-router-dom';
import { Button, buttonClass } from '@/components/ui/Button';

export function RouteError() {
  const error = useRouteError();
  const message = isRouteErrorResponse(error)
    ? error.statusText || 'This page could not be loaded.'
    : error instanceof Error
      ? error.message
      : 'Something unexpected happened.';

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center px-6 text-center">
      <p className="eyebrow mb-4">Error</p>
      <h1 className="text-h1">A small detour.</h1>
      <p className="mt-4 max-w-md text-sm text-muted">{message}</p>
      <div className="mt-8 flex gap-3">
        <Link to="/" className={buttonClass('primary')}>
          Back to the shop
        </Link>
        <Button variant="secondary" onClick={() => window.location.reload()}>
          Reload
        </Button>
      </div>
    </div>
  );
}
