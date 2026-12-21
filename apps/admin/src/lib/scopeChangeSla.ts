import { formatDuration } from './formatDuration';
import type { ScopeChangeRequestRecord } from './oracle';

export const DEFAULT_SLA_HOURS = { Submitted: 24, 'Under Review': 48 };
export const ACTIVE_SCOPE_SLA_STATUSES: ReadonlySet<string> = new Set(
  Object.keys(DEFAULT_SLA_HOURS)
);

type SlaRequest = Pick<
  ScopeChangeRequestRecord,
  | 'status'
  | 'status_changed_at'
  | 'submitted_at'
  | 'review_started_at'
  | 'updated_at'
  | 'created_at'
  | 'time_in_state_seconds'
  | 'sla_hours'
  | 'sla_due_at'
  | 'seconds_overdue'
  | 'overdue'
  | 'escalation_flag'
  | 'escalated'
>;

export function normalizeScopeChangeStatus(status: string): string {
  if (status === 'pending') return 'Submitted';
  if (status === 'approved') return 'Approved';
  if (status === 'rejected') return 'Rejected';
  return status;
}

function getStateStart(request: SlaRequest): number | undefined {
  const { status_changed_at, submitted_at, review_started_at, updated_at, created_at } = request;
  const stateTimestamps =
    request.status === 'Under Review'
      ? [review_started_at, submitted_at]
      : [submitted_at, review_started_at];
  return [status_changed_at, ...stateTimestamps, updated_at, created_at]
    .map((value) => Date.parse(value ?? ''))
    .find(Number.isFinite);
}

export function getScopeChangeSlaDueAt(request: SlaRequest): number | undefined {
  const status = normalizeScopeChangeStatus(request.status);
  if (status !== 'Submitted' && status !== 'Under Review') return undefined;

  const due = Date.parse(request.sla_due_at ?? '');
  if (Number.isFinite(due)) return due;

  const start = getStateStart(request);
  if (start !== undefined) {
    const computed = new Date(start + (request.sla_hours ?? DEFAULT_SLA_HOURS[status]) * 3_600_000);
    if (Number.isFinite(computed.getTime())) return computed.getTime();
  }
}

export function isScopeChangeOverdue(request: SlaRequest, now = Date.now()): boolean {
  if (request.overdue === true || request.escalation_flag === true || request.escalated === true) {
    return true;
  }
  const due = getScopeChangeSlaDueAt(request);
  return due !== undefined && due < now;
}

export function getScopeChangeTimeInStateSeconds(request: SlaRequest, now = Date.now()): number {
  const seconds = request.time_in_state_seconds;
  if (seconds !== undefined && Number.isFinite(seconds)) return seconds;
  const start = getStateStart(request);
  return start === undefined ? 0 : Math.max(0, (now - start) / 1000);
}

export function getScopeChangeSecondsOverdue(request: SlaRequest, now = Date.now()): number {
  const seconds = request.seconds_overdue;
  if (seconds !== undefined && Number.isFinite(seconds) && seconds > 0) return seconds;
  const due = getScopeChangeSlaDueAt(request);
  return due === undefined ? 0 : Math.max(0, (now - due) / 1000);
}

export function formatSlaDuration(seconds: number): string {
  return seconds < 60 ? '<1m' : formatDuration(seconds * 1000);
}

export function summarizeScopeChangeSla<T extends SlaRequest & { id: string }>(
  requests: readonly T[],
  now = Date.now()
) {
  const rows = requests.map((request) => ({
    request,
    overdue: isScopeChangeOverdue(request, now),
  }));
  const overdueRequests = rows
    .filter(({ overdue }) => overdue)
    .map(({ request }) => request)
    .sort(
      (a, b) =>
        getScopeChangeSecondsOverdue(b, now) - getScopeChangeSecondsOverdue(a, now) ||
        a.id.localeCompare(b.id)
    );
  const activeRequests = rows
    .filter(({ request }) =>
      ACTIVE_SCOPE_SLA_STATUSES.has(normalizeScopeChangeStatus(request.status))
    )
    .sort(
      (a, b) => Number(b.overdue) - Number(a.overdue) || a.request.id.localeCompare(b.request.id)
    )
    .map(({ request }) => request);

  return {
    total: requests.length,
    active: activeRequests.length,
    overdue: overdueRequests.length,
    overdueRequests,
    activeRequests,
  };
}
