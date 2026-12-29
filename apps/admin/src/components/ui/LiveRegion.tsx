import type { ReactNode } from 'react';

export type LivePoliteness = 'off' | 'polite' | 'assertive';

export interface LiveRegionProps {
  /** Message announced to assistive technology whenever it changes. */
  message: ReactNode;
  /** ARIA live politeness: polite for updates, assertive for critical errors. */
  politeness?: LivePoliteness;
  /** Whether the whole message should be announced instead of only the diff. */
  atomic?: boolean;
  /** Optional explicit ARIA role. Defaults to status/alert from politeness. */
  role?: 'status' | 'alert' | 'log';
  className?: string;
  'data-testid'?: string;
}

/**
 * Visually hidden live region for announcing dynamic UI updates.
 *
 * Prefer polite updates for loading/filter/content counts and assertive only
 * for critical errors. Render one region per page and update `message` as the
 * state changes so screen readers announce the new text.
 */
export function LiveRegion({
  message,
  politeness = 'polite',
  atomic = true,
  role,
  className = '',
  'data-testid': testId,
}: LiveRegionProps) {
  const resolvedRole = role ?? (politeness === 'assertive' ? 'alert' : 'status');

  return (
    <div
      role={resolvedRole}
      aria-live={politeness}
      aria-atomic={atomic ? 'true' : 'false'}
      className={`sr-only ${className}`.trim()}
      data-testid={testId}
    >
      {message}
    </div>
  );
}
