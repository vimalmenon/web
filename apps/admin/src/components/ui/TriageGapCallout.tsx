import type * as React from 'react';
import { cn } from '../../lib/utils';

/**
 * TriageGapCallout — a mobile-first callout component for triage gap alerts.
 *
 * Uses semantic HTML with role='alert' for accessibility. Styled with design
 * tokens (no hard-coded colors). Mobile-first: w-full, no fixed widths, no
 * horizontal scroll at 375px.
 */

export type TriageGapCalloutTone = 'info' | 'warning' | 'danger';

export interface TriageGapCalloutProps {
  /** Visible text content. */
  children: React.ReactNode;
  /** Visual tone mapping to design tokens. Default: 'warning'. */
  tone?: TriageGapCalloutTone;
  /** Optional title rendered above the children. */
  title?: string;
  /** Optional className for additional styling. */
  className?: string;
}

const toneClasses: Record<TriageGapCalloutTone, string> = {
  info: 'border-info bg-badge-info-background text-badge-info',
  warning: 'border-warning bg-badge-warning-background text-badge-warning',
  danger: 'border-danger bg-badge-danger-background text-badge-danger',
};

export function TriageGapCallout({
  children,
  tone = 'warning',
  title,
  className,
}: TriageGapCalloutProps) {
  return (
    <div
      role="alert"
      className={cn('w-full rounded-lg border-l-4 p-4 break-words', toneClasses[tone], className)}
    >
      {title && <h3 className="mb-2 font-semibold text-base leading-tight">{title}</h3>}
      <div className="text-sm leading-relaxed">{children}</div>
    </div>
  );
}
