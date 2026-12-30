import { AlertCircle, AlertTriangle, Info } from 'lucide-react';
import type { ReactNode } from 'react';
import { Badge, Button, Card, EmptyNote, ErrorNote, type BadgeProps } from './index';

export type FailureSeverity = 'error' | 'warning' | 'info';

export interface FailureRowDetail {
  label: string;
  value: ReactNode;
  tone?: 'danger';
}

export interface FailureRowItem {
  id?: string;
  title: string;
  message?: string;
  severity?: FailureSeverity;
  source?: string;
  timestamp?: string;
  /** Optional follow-up story id (e.g. COM-123) so StoryRow can link the failure. */
  followUpStoryId?: string;
  action?: ReactNode;
  /** Optional custom text label for the row badge (status is still text, never colour alone). */
  badgeLabel?: string;
  /** Optional tone override for the row badge. */
  badgeTone?: BadgeProps['tone'];
  /** Optional decorative icon for the row badge. */
  badgeIcon?: ReactNode;
  /** Optional key/value details rendered in a responsive two-column definition list. */
  details?: FailureRowDetail[];
}

export interface FailureRowProps {
  failures?: readonly FailureRowItem[];
  error?: string | null;
  emptyMessage?: string;
  onRetry?: () => void;
}

const severityConfig = {
  error: { label: 'Error', tone: 'danger', icon: <AlertCircle aria-hidden="true" size={14} /> },
  warning: {
    label: 'Warning',
    tone: 'warning',
    icon: <AlertTriangle aria-hidden="true" size={14} />,
  },
  info: { label: 'Info', tone: 'info', icon: <Info aria-hidden="true" size={14} /> },
} as const;

/**
 * Generic, composable failure row built from the shared ui primitives.
 * Handles the error and empty states; populated failures render with a text
 * and icon severity badge so status is never conveyed by colour alone.
 */
export function FailureRow({
  failures = [],
  error = null,
  emptyMessage = 'No failures recorded.',
  onRetry,
}: FailureRowProps) {
  if (error) {
    return <ErrorNote onRetry={onRetry}>{error}</ErrorNote>;
  }

  if (failures.length === 0) {
    return <EmptyNote>{emptyMessage}</EmptyNote>;
  }

  return (
    <ul className="w-full max-w-full space-y-3">
      {failures.map((failure, index) => {
        const severity = severityConfig[failure.severity ?? 'error'];
        return (
          <Card
            as="li"
            key={failure.id ?? `${failure.title}-${index}`}
            data-testid="failure-row"
            className="min-w-0 w-full max-w-full p-3"
          >
            <div className="flex min-w-0 flex-wrap items-start justify-between gap-2">
              <h4 className="min-w-0 break-words text-sm font-semibold text-foreground">
                {failure.title}
              </h4>
              <Badge
                size="md"
                tone={failure.badgeTone ?? severity.tone}
                icon={failure.badgeIcon ?? severity.icon}
                wrap
              >
                {failure.badgeLabel ?? severity.label}
              </Badge>
            </div>
            {failure.message && (
              <p className="mt-1 break-words text-sm text-muted">{failure.message}</p>
            )}
            {failure.followUpStoryId && (
              <div className="mt-2 min-w-0">
                <a
                  href={`/work/stories/${failure.followUpStoryId}`}
                  aria-label={`Follow-up story ${failure.followUpStoryId}`}
                  className="inline-flex max-w-full min-h-11 items-center break-words"
                >
                  <Badge size="md" tone="info" wrap className="min-h-11">
                    {`Follow-up: ${failure.followUpStoryId}`}
                  </Badge>
                </a>
              </div>
            )}
            {failure.details && failure.details.length > 0 ? (
              <dl className="mt-2 grid grid-cols-1 gap-x-4 gap-y-1 text-sm sm:grid-cols-2">
                {failure.details.map((detail) => (
                  <div key={detail.label} className="min-w-0">
                    <dt className="text-muted">{detail.label}</dt>
                    <dd
                      className={`break-words${detail.tone === 'danger' ? ' font-medium text-danger' : ''}`}
                    >
                      {detail.value}
                    </dd>
                  </div>
                ))}
              </dl>
            ) : (
              (failure.source || failure.timestamp) && (
                <dl className="mt-2 grid grid-cols-1 gap-x-4 gap-y-1 text-xs sm:grid-cols-2">
                  {failure.source && (
                    <div className="min-w-0">
                      <dt className="text-muted">Source</dt>
                      <dd className="break-words">{failure.source}</dd>
                    </div>
                  )}
                  {failure.timestamp && (
                    <div className="min-w-0">
                      <dt className="text-muted">Time</dt>
                      <dd className="break-words">{failure.timestamp}</dd>
                    </div>
                  )}
                </dl>
              )
            )}
            {(failure.action || onRetry) && (
              <div className="mt-2 flex w-full flex-wrap gap-2 sm:w-auto">
                {failure.action}
                {onRetry && (
                  <Button variant="outline" className="min-h-11 w-full sm:w-auto" onClick={onRetry}>
                    Retry
                  </Button>
                )}
              </div>
            )}
          </Card>
        );
      })}
    </ul>
  );
}
