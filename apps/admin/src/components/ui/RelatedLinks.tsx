import { Link } from 'react-router-dom';
import type { LucideIcon } from 'lucide-react';

export type RelatedLink = { to: string; label: string; icon?: LucideIcon };

export function RelatedLinks({
  links,
  'aria-label': ariaLabel = 'Related pages',
}: {
  links: RelatedLink[];
  'aria-label'?: string;
}) {
  if (links.length === 0) return null;

  return (
    <nav aria-label={ariaLabel} className="mb-4 flex flex-wrap items-center gap-2">
      <span className="text-xs font-medium uppercase tracking-wide text-muted">Related</span>
      <div className="flex flex-wrap gap-2">
        {links.map((link) => {
          const Icon = link.icon;

          return (
            <Link
              key={link.to}
              to={link.to}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 text-sm font-medium text-foreground hover:bg-surface-muted hover:text-foreground focus:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              {Icon && <Icon aria-hidden className="h-3.5 w-3.5 shrink-0" />}
              {link.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
