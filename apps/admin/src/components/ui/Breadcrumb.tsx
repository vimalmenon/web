import { Fragment } from 'react';
import { Home } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import type { LucideIcon } from 'lucide-react';
import type { NavGroup, NavItem } from '../../nav';
import { isStoriesPath } from '../../nav';

type Crumb = { text: string; to?: string; icon?: LucideIcon };

export default function Breadcrumb({ items }: { items: (NavItem | NavGroup)[] }) {
  const { pathname } = useLocation();
  const home: Crumb = { text: 'Home', to: '/', icon: Home };
  let crumbs: Crumb[] = [home];

  if (pathname !== '/') {
    for (const item of items) {
      if ('children' in item) {
        const child = item.children.find(
          (entry) => entry.to !== '/' && pathname.startsWith(entry.to)
        );
        if (child) {
          crumbs = [home, { text: item.text, to: item.to }, { text: child.text, to: child.to }];
          break;
        }
        if (item.to && pathname.startsWith(item.to)) {
          crumbs = [home, { text: item.text, to: item.to }];
          break;
        }
      } else if (
        item.to !== '/' &&
        (pathname.startsWith(item.to) ||
          (item.to === '/stories/backlog' && isStoriesPath(pathname)))
      ) {
        crumbs = [home, { text: item.text, to: item.to }];
        break;
      }
    }
  }

  return (
    <nav aria-label="Breadcrumb">
      <ol className="flex flex-wrap items-center gap-1 text-xs text-muted sm:gap-2 sm:text-sm md:gap-3">
        {crumbs.map((crumb, index) => {
          const isLast = index === crumbs.length - 1;
          const isMiddle = index > 0 && !isLast;
          const className = isMiddle ? 'max-w-[10rem] truncate' : undefined;
          const Icon = crumb.icon;

          return (
            <Fragment key={`${crumb.text}-${index}`}>
              {index > 0 && (
                <li aria-hidden className="text-muted">
                  /
                </li>
              )}
              <li>
                {isLast ? (
                  <span aria-current="page" className="inline-flex items-center gap-1 sm:gap-1.5">
                    {Icon && <Icon aria-hidden className="h-4 w-4" />}
                    {crumb.text}
                  </span>
                ) : crumb.to ? (
                  <Link
                    to={crumb.to}
                    className="inline-flex min-h-11 items-center gap-1 rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:gap-1.5"
                  >
                    {Icon && <Icon aria-hidden className="mr-1 inline h-4 w-4" />}
                    <span className={className}>{crumb.text}</span>
                  </Link>
                ) : (
                  <span className={className}>{crumb.text}</span>
                )}
              </li>
            </Fragment>
          );
        })}
      </ol>
    </nav>
  );
}
