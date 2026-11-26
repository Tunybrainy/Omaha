import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

export function SectionHeading({
  eyebrow,
  title,
  action,
}: {
  eyebrow?: string;
  title: string;
  action?: { label: string; to: string } | ReactNode;
}) {
  return (
    <div className="mb-8 flex items-end justify-between gap-6 border-b border-line pb-5">
      <div>
        {eyebrow ? <p className="eyebrow mb-2">{eyebrow}</p> : null}
        <h2 className="text-h2">{title}</h2>
      </div>
      {action && 'to' in (action as { to: string }) ? (
        <Link
          to={(action as { to: string }).to}
          className="group inline-flex items-center gap-2 whitespace-nowrap text-[11px] uppercase tracking-[0.16em] text-muted hover:text-ink"
        >
          {(action as { label: string }).label}
          <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
        </Link>
      ) : (
        (action as ReactNode)
      )}
    </div>
  );
}
