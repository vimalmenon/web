import type { ScopeDecisionRecord } from '../lib/oracle';
import { Badge, Card, EmptyNote, ErrorNote, Skeleton, type Tone } from './ui';

function decisionTone(decision: string): Tone {
  if (decision === 'Approved') return 'success';
  if (decision === 'Rejected') return 'danger';
  if (decision === 'Under Review') return 'warning';
  if (decision === 'Submitted') return 'info';
  return 'neutral';
}

export function formatDecisionTimestamp(timestamp: string) {
  const date = new Date(timestamp);
  return timestamp && !Number.isNaN(date.getTime())
    ? date.toLocaleString()
    : timestamp || 'Unknown time';
}

export default function ScopeDecisionTimeline({
  decisions,
  loading = false,
  error = false,
  onRetry,
}: {
  decisions: ScopeDecisionRecord[] | null;
  loading?: boolean;
  error?: boolean;
  onRetry?: () => void;
}) {
  return (
    <Card className="min-w-0">
      <div className="flex flex-wrap items-center gap-1.5 sm:justify-between sm:gap-2">
        <h3 className="text-base font-semibold">Decision timeline</h3>
        {decisions !== null && <Badge>{decisions.length} decision(s)</Badge>}
      </div>
      <div className="mt-3">
        {loading ? (
          <Skeleton rows={2} />
        ) : error ? (
          <ErrorNote onRetry={onRetry}>Could not load decision history.</ErrorNote>
        ) : decisions === null || decisions.length === 0 ? (
          <EmptyNote>No decisions yet.</EmptyNote>
        ) : (
          <ol className="space-y-2 sm:space-y-3 md:space-y-4">
            {decisions.map((decision) => (
              <li
                key={decision.id || `${decision.timestamp}-${decision.decision}`}
                className="min-w-0 rounded border border-border bg-surface-muted/30 p-3"
              >
                <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                  <Badge tone={decisionTone(decision.decision)}>
                    {decision.decision || 'Unknown'}
                  </Badge>
                  <span className="break-words text-sm font-medium text-foreground">
                    {decision.reviewer || 'Unknown reviewer'}
                  </span>
                  <time
                    dateTime={decision.timestamp}
                    className="break-words text-sm leading-relaxed text-muted"
                  >
                    {formatDecisionTimestamp(decision.timestamp)}
                  </time>
                </div>
                {(decision.from_status || decision.to_status) && (
                  <p className="mt-1 break-words text-sm text-muted">
                    {decision.from_status || 'Unknown'} → {decision.to_status || 'Unknown'}
                  </p>
                )}
                <p className="mt-1 min-w-0 break-words text-sm leading-relaxed text-foreground">
                  {decision.rationale || 'No rationale recorded.'}
                </p>
              </li>
            ))}
          </ol>
        )}
      </div>
    </Card>
  );
}
