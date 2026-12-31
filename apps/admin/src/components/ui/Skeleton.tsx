import { cn } from '../../lib/utils';

/**
 * shadcn/ui Skeleton primitive — single animated placeholder block.
 * See https://ui.shadcn.com/docs/components/skeleton
 */
export function SkeletonPrimitive({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn('animate-pulse motion-reduce:animate-none rounded-md bg-primary/10', className)}
      {...props}
    />
  );
}

/**
 * Backwards-compatible multi-row Skeleton wrapper with accessibility support.
 * Preserves the legacy props API (rows, decorative, label, aria-label,
 * ariaLabel) used across the admin app while rendering the shadcn/ui Skeleton
 * primitive for each placeholder row.
 */
export function Skeleton({
  rows = 3,
  decorative,
  label,
  'aria-label': ariaLabelProp,
  ariaLabel,
}: {
  rows?: number;
  decorative?: boolean;
  label?: string;
  'aria-label'?: string;
  ariaLabel?: string;
}) {
  const placeholders = Array.from({ length: rows }, (_, i) => (
    <SkeletonPrimitive
      key={i}
      aria-hidden="true"
      className="pointer-events-none h-8 w-full select-none rounded"
    />
  ));

  if (decorative === true) {
    return (
      <div className="pointer-events-none space-y-2 select-none" aria-hidden="true">
        {placeholders}
      </div>
    );
  }

  const accessibleLabel = label ?? ariaLabel ?? ariaLabelProp ?? 'Loading';
  return (
    <div
      className="pointer-events-none space-y-2 select-none"
      role="status"
      aria-label={accessibleLabel}
      aria-busy="true"
      aria-live="polite"
      aria-atomic="true"
    >
      {placeholders}
      <span className="sr-only">{accessibleLabel}</span>
    </div>
  );
}
