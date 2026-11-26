import type { ReactNode } from 'react';
import { AlertTriangle, PackageOpen } from 'lucide-react';
import { Button } from './Button';

export function EmptyState({
  title,
  description,
  action,
  icon,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center border border-line bg-paper px-6 py-16 text-center">
      <div className="mb-5 text-muted" aria-hidden="true">
        {icon ?? <PackageOpen className="size-8" strokeWidth={1.25} />}
      </div>
      <h3 className="text-xl">{title}</h3>
      {description ? <p className="mt-2 max-w-sm text-sm text-muted">{description}</p> : null}
      {action ? <div className="mt-6">{action}</div> : null}
    </div>
  );
}

export function ErrorState({
  title = 'Something went wrong',
  description = 'We could not load this right now. Please try again.',
  onRetry,
}: {
  title?: string;
  description?: string;
  onRetry?: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center border border-line bg-paper px-6 py-14 text-center">
      <AlertTriangle className="mb-4 size-7 text-danger" strokeWidth={1.5} aria-hidden="true" />
      <h3 className="text-xl">{title}</h3>
      <p className="mt-2 max-w-sm text-sm text-muted">{description}</p>
      {onRetry ? (
        <Button variant="secondary" className="mt-6" onClick={onRetry}>
          Try again
        </Button>
      ) : null}
    </div>
  );
}
