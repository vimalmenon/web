import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

interface BreadcrumbProps {
  items: BreadcrumbItem[];
}

/**
 * Accessible breadcrumb navigation.
 * - Uses semantic <nav> with aria-label
 * - Uses <ol> for ordered list
 * - Truncates long labels on small screens (max-w-32 sm:max-w-none)
 * - Current page marked with aria-current="page"
 * - Touch-friendly link targets (min-h-[44px])
 */
export function Breadcrumb({ items }: BreadcrumbProps) {
  return (
    <nav aria-label="Breadcrumb" className="mb-4">
      <ol className="flex flex-wrap items-center gap-x-1 gap-y-1 text-sm text-muted-foreground">
        {items.map((item, index) => {
          const isLast = index === items.length - 1;
          return (
            <li key={index} className="flex items-center min-w-0">
              {index > 0 && (
                <ChevronRight
                  className="h-4 w-4 mx-1 shrink-0 text-muted-foreground"
                  aria-hidden="true"
                />
              )}
              {isLast || !item.href ? (
                <span
                  className="font-medium text-foreground truncate max-w-32 sm:max-w-xs"
                  aria-current={isLast ? 'page' : undefined}
                  title={item.label}
                >
                  {item.label}
                </span>
              ) : (
                <Link
                  to={item.href}
                  className="hover:text-foreground transition-colors truncate max-w-32 sm:max-w-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary min-h-[44px] inline-flex items-center"
                  title={item.label}
                >
                  {item.label}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
