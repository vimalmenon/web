import { useId, type ReactNode } from 'react';

export interface SummaryBlockItem {
  label: string;
  value: ReactNode;
}

export interface SummaryBlockProps {
  title: string;
  children?: ReactNode;
  items?: readonly SummaryBlockItem[];
  actions?: ReactNode;
  id?: string;
  className?: string;
}

/**
 * Generic, props-driven summary section used by panels that present a title,
 * optional body content, label/value pairs and optional actions.
 */
export function SummaryBlock({
  title,
  children,
  items,
  actions,
  id,
  className,
}: SummaryBlockProps) {
  const generatedId = useId();
  const headingId = id ?? `summary-block-${generatedId}`;
  const classes = ['w-full max-w-full min-w-0', className].filter(Boolean).join(' ');

  return (
    <section aria-labelledby={headingId} className={classes} data-slot="summary-block">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 id={headingId} className="min-w-0 break-words text-sm font-semibold">
          {title}
        </h3>
        {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
      </div>
      {children ? <div className="mt-2 min-w-0 break-words">{children}</div> : null}
      {items && items.length > 0 ? (
        <dl className="mt-2 grid grid-cols-1 gap-x-4 gap-y-1 text-sm sm:grid-cols-2">
          {items.map((item) => (
            <div key={item.label} className="min-w-0 break-words">
              <dt className="text-xs font-medium text-muted">{item.label}</dt>
              <dd className="break-words">{item.value}</dd>
            </div>
          ))}
        </dl>
      ) : null}
    </section>
  );
}
