import { Fragment } from 'react';
import { Home } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import type { LucideIcon } from 'lucide-react';
import type { NavGroup, NavItem } from '../../nav';
import { isStoriesPath } from '../../nav';
import {
  Breadcrumb as BreadcrumbRoot,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from './breadcrumb-primitives';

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
    <BreadcrumbRoot>
      <BreadcrumbList>
        {crumbs.map((crumb, index) => {
          const isLast = index === crumbs.length - 1;
          const isMiddle = index > 0 && !isLast;
          const textClassName = isMiddle ? 'max-w-48 truncate' : undefined;
          const Icon = crumb.icon;

          return (
            <Fragment key={`${crumb.text}-${index}`}>
              {index > 0 && <BreadcrumbSeparator />}
              <BreadcrumbItem>
                {isLast ? (
                  <BreadcrumbPage>
                    {Icon && <Icon aria-hidden className="h-4 w-4" />}
                    {crumb.text}
                  </BreadcrumbPage>
                ) : crumb.to ? (
                  <BreadcrumbLink asChild>
                    <Link to={crumb.to}>
                      {Icon && <Icon aria-hidden className="mr-1 inline h-4 w-4" />}
                      <span className={textClassName}>{crumb.text}</span>
                    </Link>
                  </BreadcrumbLink>
                ) : (
                  <span className={textClassName}>{crumb.text}</span>
                )}
              </BreadcrumbItem>
            </Fragment>
          );
        })}
      </BreadcrumbList>
    </BreadcrumbRoot>
  );
}
