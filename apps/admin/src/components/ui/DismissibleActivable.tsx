import { type ReactNode } from 'react';

/**
 * A wrapper component that provides dismissible and activable behavior with
 * accessible 44px touch targets. Used for panels, notes, and other UI elements
 * that can be dismissed or toggled.
 *
 * Touch targets meet WCAG 2.1 AAA requirements (minimum 44x44px).
 */
export function DismissibleActivable({
  children,
  onDismiss,
  onActivate,
  dismissLabel = 'Dismiss',
  activateLabel = 'Activate',
  showDismiss = true,
  showActivate = false,
  className = '',
}: {
  children: ReactNode;
  onDismiss?: () => void;
  onActivate?: () => void;
  dismissLabel?: string;
  activateLabel?: string;
  showDismiss?: boolean;
  showActivate?: boolean;
  className?: string;
}) {
  return (
    <div className={`relative ${className}`}>
      {children}
      {(showDismiss || showActivate) && (
        <div className="absolute right-1 top-1 flex flex-col gap-1 sm:right-2 sm:top-2 sm:flex-row sm:gap-2 md:gap-3 lg:right-3 lg:top-3">
          {showActivate && onActivate && (
            <button
              type="button"
              onClick={onActivate}
              aria-label={activateLabel}
              className="flex h-11 w-11 min-h-11 min-w-11 items-center justify-center rounded-md border border-border bg-surface text-muted hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-12 sm:w-12"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M9 11l3 3L22 4" />
                <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
              </svg>
            </button>
          )}
          {showDismiss && onDismiss && (
            <button
              type="button"
              onClick={onDismiss}
              aria-label={dismissLabel}
              className="flex h-11 w-11 min-h-11 min-w-11 items-center justify-center rounded-md border border-border bg-surface text-muted hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-12 sm:w-12"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M18 6L6 18" />
                <path d="M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
