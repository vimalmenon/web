import {
  ACTIVE_SCOPE_SLA_STATUSES,
  formatSlaDuration,
  getScopeChangeTimeInStateSeconds,
  isScopeChangeOverdue,
  normalizeScopeChangeStatus,
} from '../../lib/scopeChangeSla';
import type { ScopeChangeRequestRecord } from '../../lib/oracle';
import { Badge } from '../ui';

export function ScopeChangeRequestSla({
  request,
  detail = false,
}: {
  request: ScopeChangeRequestRecord;
  detail?: boolean;
}) {
  const now = Date.now();
  const seconds = getScopeChangeTimeInStateSeconds(request, now);
  const overdue = isScopeChangeOverdue(request, now);
  const active = ACTIVE_SCOPE_SLA_STATUSES.has(normalizeScopeChangeStatus(request.status));

  return (
    <>
      {overdue ? (
        <Badge tone="danger">Escalation</Badge>
      ) : detail && active ? (
        <Badge tone="info">SLA: On track</Badge>
      ) : detail && request.sla_status === 'closed' ? (
        <Badge>SLA: Closed</Badge>
      ) : detail && request.sla_status === 'not_applicable' ? (
        <Badge>SLA: Not applicable</Badge>
      ) : null}
      {(seconds > 0 || (detail && request.time_in_state_seconds === 0)) && (
        <span className="break-words text-sm text-muted">
          Time in state {formatSlaDuration(seconds)}
        </span>
      )}
    </>
  );
}
