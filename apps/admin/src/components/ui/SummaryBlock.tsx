import type { ReactNode } from 'react';
import { Card } from './index';

export interface SummaryBlockItem {
  label: ReactNode;
  value: ReactNode;
}

export interface SummaryBlockProps {
  title: string;
  children?: ReactNode;
  items?: readonly SummaryBlockItem[];
  actions?: ReactNode;
  className?: string;
}

/**
 * Generic, props-driven summary primitive built on the shared Card.
 * Renders a semantic section with a heading and <dl> for item pairs.
 */
export function SummaryBlock({
  title,
  children,
  items = [],
  actions,
  className = '',
}: SummaryBlockProps) {
  return (
    <section aria-label={title} className={`min-w-0 w-full max-w-full ${className}`.trim()}>
      <Card as="div" className="min-w-0 w-full max-w-full p-4">
        <div className="flex min-w-0 flex-wrap items-start justify-between gap-2">
          <h3 className="min-w-0 break-words text-base font-semibold text-foreground">{title}</h3>
          {actions && (
            <div className="flex min-h-11 w-full flex-wrap items-center gap-2 sm:w-auto">
              {actions}
            </div>
          )}
        </div>
        {items.length > 0 && (
          <dl className="mt-3 grid grid-cols-1 gap-x-4 gap-y-2 text-sm sm:grid-cols-2">
            {items.map((item, index) => (
              <div key={index} className="min-w-0">
                <dt className="break-words text-muted">{item.label}</dt>
                <dd className="break-words">{item.value}</dd>
              </div>
            ))}
          </dl>
        )}
        {children && <div className="mt-3 min-w-0 break-words text-sm">{children}</div>}
      </Card>
    </section>
  );
}
