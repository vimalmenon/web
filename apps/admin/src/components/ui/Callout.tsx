import type * as React from 'react';
import type { ReactNode } from 'react';

export type CalloutVariant = 'info' | 'warning' | 'error' | 'success';

export type CalloutProps = {
  children: ReactNode;
  variant?: CalloutVariant;
  title?: string;
  className?: string;
  role?: React.AriaRole;
  'data-testid'?: string;
};

const VARIANT_STYLES: Record<CalloutVariant, string> = {
  info: 'border-accent bg-accent/5 text-accent',
  warning: 'border-warning bg-warning/5 text-warning',
  error: 'border-danger bg-danger/5 text-danger',
  success: 'border-success bg-success/5 text-success',
};

const DEFAULT_ROLE: Record<CalloutVariant, React.AriaRole> = {
  info: 'status',
  warning: 'status',
  error: 'alert',
  success: 'status',
};

/**
 * Generic, composable callout for contextual messages (info, warnings, errors, success).
 * Mobile-first: no fixed pixel widths, break-words, flexible layout.
 */
export function Callout({
  children,
  variant = 'info',
  title,
  className = '',
  role,
  'data-testid': testId,
}: CalloutProps) {
  const resolvedRole = role ?? DEFAULT_ROLE[variant];
  const styles = VARIANT_STYLES[variant];

  return (
    <div
      role={resolvedRole}
      aria-live={resolvedRole === 'alert' ? 'assertive' : 'polite'}
      data-testid={testId}
      className={`w-full min-w-0 break-words rounded-card border p-3 sm:p-4 ${styles} ${className}`.trim()}
    >
      {title && <h3 className="mb-1 break-words text-sm font-semibold leading-tight">{title}</h3>}
      <div className="break-words text-sm leading-relaxed">{children}</div>
    </div>
  );
}
