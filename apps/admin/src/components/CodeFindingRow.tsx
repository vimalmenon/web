import { useState } from 'react';
import { Badge, Button, Textarea } from './ui';
import type { Tone } from './ui';
import type { CodeFinding, CodeFindingSeverity } from '../lib/helios';

function severityTone(severity: CodeFindingSeverity): Tone {
  if (severity === 'high') return 'danger';
  if (severity === 'medium') return 'warning';
  return 'success';
}

function categoryTone(category: string): Tone {
  if (category === 'bug-risk') return 'danger';
  if (category === 'missing-test' || category === 'duplication') return 'warning';
  if (category === 'dead-code') return 'neutral';
  return 'info';
}

export function CodeFindingRow({
  finding,
  busy = false,
  onApprove,
  onDismiss,
}: {
  finding: CodeFinding;
  busy?: boolean;
  onApprove: (id: string) => void;
  onDismiss: (id: string, reason: string) => void;
}) {
  const [confirming, setConfirming] = useState(false);
  const [reason, setReason] = useState('');

  return (
    <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0 flex-1 space-y-2">
        <div className="flex flex-wrap items-center gap-1">
          <Badge tone={severityTone(finding.severity)}>{finding.severity}</Badge>
          <Badge tone={categoryTone(finding.category)}>{finding.category}</Badge>
          <Badge tone="neutral">{finding.rule_id}</Badge>
          {finding.status === 'approved' && finding.created_identifier && (
            <Badge tone="success">approved</Badge>
          )}
          {finding.status === 'dismissed' && <Badge tone="neutral">dismissed</Badge>}
        </div>
        <p className="break-words font-semibold">{finding.title}</p>
        <p className="break-words font-mono text-xs text-muted">
          {finding.repo}:{finding.file}:{finding.line}
        </p>
        <p className="break-words text-sm">
          <span className="font-medium">Evidence:</span> {finding.evidence}
        </p>
        <p className="break-words text-sm">
          <span className="font-medium">Suggested ticket:</span> {finding.suggested_ticket_title}
        </p>
        {finding.what_to_fix && (
          <p className="break-words text-xs text-muted">Fix: {finding.what_to_fix}</p>
        )}
        {finding.created_identifier && finding.status === 'approved' && (
          <p className="break-words text-sm font-medium text-success">
            Created {finding.created_identifier}
          </p>
        )}
        {finding.status === 'dismissed' && finding.dismiss_reason && (
          <p className="break-words text-xs text-muted">Dismissed: {finding.dismiss_reason}</p>
        )}
        {confirming && finding.status === 'pending' && (
          <div className="mt-2 flex min-w-0 flex-col gap-2">
            <Textarea
              aria-label="Dismiss reason"
              value={reason}
              onChange={setReason}
              placeholder="Why is this finding dismissed?"
            />
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <Button
                className="min-h-11 w-full sm:w-auto"
                size="sm"
                variant="outline"
                disabled={busy}
                onClick={() => {
                  onDismiss(finding.id, reason);
                  setConfirming(false);
                }}
              >
                Confirm dismiss
              </Button>
              <Button
                className="min-h-11 w-full sm:w-auto"
                size="sm"
                variant="ghost"
                disabled={busy}
                onClick={() => setConfirming(false)}
              >
                Cancel
              </Button>
            </div>
          </div>
        )}
      </div>
      {finding.status === 'pending' && !confirming && (
        <div className="flex w-full shrink-0 flex-col gap-2 sm:w-auto">
          <Button
            className="min-h-11 w-full sm:w-auto"
            size="sm"
            disabled={busy}
            onClick={() => onApprove(finding.id)}
          >
            {busy ? 'Approving…' : 'Approve'}
          </Button>
          <Button
            className="min-h-11 w-full sm:w-auto"
            size="sm"
            variant="outline"
            disabled={busy}
            onClick={() => setConfirming(true)}
          >
            Dismiss
          </Button>
        </div>
      )}
    </div>
  );
}

export default CodeFindingRow;
