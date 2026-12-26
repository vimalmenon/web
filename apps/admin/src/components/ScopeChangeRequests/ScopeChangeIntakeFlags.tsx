import type {
  ScopeChangeDuplicateCandidate,
  ScopeChangeDuplicateResolution,
  ScopeChangeIntakeConflict,
} from '../../lib/oracle';
import { Badge, Button, ErrorNote, Input } from '../ui';

export function ScopeChangeIntakeFlags({
  duplicates,
  conflicts,
  resolutions,
  reason,
  onReasonChange,
  resolvingKey,
  disabled,
  error,
  onDismiss,
  onMerge,
}: {
  duplicates: ScopeChangeDuplicateCandidate[];
  conflicts: ScopeChangeIntakeConflict[];
  resolutions: ScopeChangeDuplicateResolution[];
  reason: string;
  onReasonChange: (value: string) => void;
  resolvingKey: string | null;
  disabled: boolean;
  error: string | null;
  onDismiss: (candidateId: string) => void;
  onMerge: (candidateId: string) => void;
}) {
  return (
    <section aria-label="Intake flags" className="mt-4 min-w-0 rounded border border-border p-3">
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <h4 className="break-words text-base font-semibold">Intake flags</h4>
        {duplicates.length > 0 && (
          <Badge tone="warning" wrap>
            {duplicates.length} possible duplicate{duplicates.length === 1 ? '' : 's'}
          </Badge>
        )}
        {conflicts.length > 0 && (
          <Badge tone="danger" wrap>
            {conflicts.length} conflict{conflicts.length === 1 ? '' : 's'}
          </Badge>
        )}
        {resolutions.length > 0 && (
          <Badge tone="success" wrap>
            {resolutions.length} resolved
          </Badge>
        )}
      </div>
      {duplicates.length === 0 && conflicts.length === 0 && (
        <p className="mt-1 break-words text-sm text-muted">
          {resolutions.length === 0
            ? 'No likely duplicates or conflicting scope detected on intake.'
            : 'No open duplicate flags or conflicting scope detected.'}
        </p>
      )}
      {duplicates.length > 0 && (
        <div className="mt-2 min-w-0">
          <h5 className="break-words text-sm font-semibold">Possible duplicates</h5>
          <div className="mt-2 min-w-0">
            <label htmlFor="duplicate-resolution-reason" className="block text-sm font-medium">
              Resolution note (optional)
            </label>
            <Input
              id="duplicate-resolution-reason"
              value={reason}
              disabled={disabled}
              onChange={(event) => onReasonChange(event.target.value)}
              placeholder="Why is this pair a duplicate or a false positive?"
              className="w-full min-w-0"
            />
          </div>
          <ul className="mt-1 space-y-2">
            {duplicates.map((candidate) => (
              <li
                key={candidate.request_id}
                className="min-w-0 rounded border border-border bg-surface-muted/30 p-2 text-sm"
              >
                <div className="flex min-w-0 flex-wrap items-center gap-2">
                  <span className="break-words font-medium">{candidate.request_id}</span>
                  <Badge tone="warning" wrap>
                    {Math.round(candidate.similarity * 100)}% similar
                  </Badge>
                  <span className="break-words text-xs text-muted">{candidate.status}</span>
                </div>
                <p className="mt-1 break-words text-xs text-muted">
                  {candidate.reasons.join(', ')}
                </p>
                {(candidate.shared_in_scope.length > 0 ||
                  candidate.shared_out_of_scope.length > 0) && (
                  <p className="mt-1 break-words wrap-anywhere text-xs text-muted">
                    Shared in scope:{' '}
                    {candidate.shared_in_scope.length > 0
                      ? candidate.shared_in_scope.join(', ')
                      : 'none'}{' '}
                    · Shared out of scope:{' '}
                    {candidate.shared_out_of_scope.length > 0
                      ? candidate.shared_out_of_scope.join(', ')
                      : 'none'}
                  </p>
                )}
                <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                  <Button
                    variant="outline"
                    disabled={disabled}
                    aria-busy={resolvingKey === `${candidate.request_id}:dismiss`}
                    onClick={() => onDismiss(candidate.request_id)}
                  >
                    {resolvingKey === `${candidate.request_id}:dismiss`
                      ? 'Dismissing…'
                      : 'Dismiss false positive'}
                  </Button>
                  <Button
                    variant="primary"
                    className="min-w-0 break-words wrap-anywhere text-left"
                    disabled={disabled}
                    aria-busy={resolvingKey === `${candidate.request_id}:merge`}
                    onClick={() => onMerge(candidate.request_id)}
                  >
                    {resolvingKey === `${candidate.request_id}:merge`
                      ? 'Merging…'
                      : `Merge into ${candidate.request_id}`}
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
      {conflicts.length > 0 && (
        <div className="mt-3 min-w-0">
          <h5 className="break-words text-sm font-semibold">Conflicting scope</h5>
          <ul className="mt-1 space-y-2">
            {conflicts.map((conflict, index) => (
              <li
                key={`${conflict.kind}:${conflict.request_id ?? ''}:${conflict.feature ?? ''}:${conflict.entry ?? ''}:${index}`}
                className="flex min-w-0 flex-wrap items-start gap-2 rounded border border-border bg-surface-muted/30 p-2 text-sm"
              >
                <Badge tone={conflict.kind === 'active_story_conflict' ? 'warning' : 'danger'} wrap>
                  {conflict.kind === 'active_story_conflict'
                    ? 'Active story conflict'
                    : 'Open request conflict'}
                </Badge>
                <span className="min-w-0 break-words wrap-anywhere">{conflict.message}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {error && (
        <div className="mt-2">
          <ErrorNote>{error}</ErrorNote>
        </div>
      )}
      {resolutions.length > 0 && (
        <div className="mt-3 min-w-0">
          <h5 className="break-words text-sm font-semibold">Resolved duplicate flags</h5>
          <ul className="mt-1 space-y-2">
            {resolutions.map((resolution) => (
              <li
                key={resolution.candidate_request_id}
                className="min-w-0 rounded border border-border bg-surface-muted/30 p-2 text-sm"
              >
                <div className="flex min-w-0 flex-wrap items-center gap-2">
                  <Badge tone={resolution.decision === 'merged' ? 'warning' : 'neutral'} wrap>
                    {resolution.decision === 'merged'
                      ? 'Merged'
                      : resolution.decision === 'dismissed'
                        ? 'Dismissed false positive'
                        : resolution.decision}
                  </Badge>
                  <span className="break-words wrap-anywhere font-medium">
                    {resolution.candidate_request_id}
                  </span>
                  {resolution.merged_into && (
                    <span className="break-words wrap-anywhere text-xs text-muted">
                      merged into {resolution.merged_into}
                    </span>
                  )}
                </div>
                {resolution.reason && (
                  <p className="mt-1 break-words text-xs text-foreground">{resolution.reason}</p>
                )}
                <p className="mt-1 break-words wrap-anywhere text-xs text-muted">
                  {resolution.actor} ·{' '}
                  {resolution.decided_at
                    ? new Date(resolution.decided_at).toLocaleString()
                    : 'Unknown time'}
                  {resolution.audit_event_id ? ` · audit ${resolution.audit_event_id}` : ''}
                </p>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
