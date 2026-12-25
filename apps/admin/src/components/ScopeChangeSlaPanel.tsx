import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { listScopeChangeRequests, type ScopeChangeRequestRecord } from '../lib/oracle';
import {
  formatSlaDuration,
  getScopeChangeSecondsOverdue,
  getScopeChangeSlaDueAt,
  getScopeChangeTimeInStateSeconds,
  isScopeChangeOverdue,
  normalizeScopeChangeStatus,
  summarizeScopeChangeSla,
} from '../lib/scopeChangeSla';
import { Badge, Card, EmptyNote, ErrorNote, Skeleton } from './ui';

function SlaRequestList({
  requests,
  overdue,
  now,
}: {
  requests: ScopeChangeRequestRecord[];
  overdue: boolean;
  now: number;
}) {
  const heading = overdue ? 'Overdue scope change requests' : 'Active scope change requests';
  return (
    <section aria-label={heading} className="min-w-0">
      <h4 className="mb-2 text-sm font-semibold">{heading}</h4>
      <ul className="space-y-2">
        {requests.map((request) => {
          const due = getScopeChangeSlaDueAt(request);
          const secondsOverdue = overdue ? getScopeChangeSecondsOverdue(request, now) : 0;
          const status = normalizeScopeChangeStatus(request.status);
          return (
            <li
              key={request.id}
              className="min-w-0 break-words wrap-anywhere rounded-lg border border-border px-3 py-2"
            >
              <div className="flex min-w-0 flex-wrap items-center gap-1.5 sm:gap-2">
                <span className="min-w-0 font-medium">{request.id}</span>
                <Badge tone={status === 'Under Review' ? 'warning' : 'neutral'} wrap>
                  {status}
                </Badge>
                <Badge tone={overdue ? 'danger' : 'info'}>
                  {overdue ? 'Escalation' : 'On track'}
                </Badge>
              </div>
              <p className="mt-1 flex flex-wrap gap-x-2 gap-y-1 text-sm text-muted sm:gap-x-3">
                {secondsOverdue > 0 && <span>Overdue by {formatSlaDuration(secondsOverdue)}</span>}
                <span>
                  Time in state {formatSlaDuration(getScopeChangeTimeInStateSeconds(request, now))}
                </span>
                {due !== undefined && (
                  <span>
                    SLA due{' '}
                    <time dateTime={new Date(due).toISOString()}>
                      {new Date(due).toLocaleString()}
                    </time>
                  </span>
                )}
              </p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function ScopeChangeSlaPanel() {
  const [requests, setRequests] = useState<ScopeChangeRequestRecord[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let current = true;
    void listScopeChangeRequests().then(
      (result) => {
        if (current) setRequests(result);
      },
      () => {
        if (current) setFailed(true);
      }
    );
    return () => {
      current = false;
    };
  }, [attempt]);

  const now = Date.now();
  const summary = requests && summarizeScopeChangeSla(requests, now);
  const onTrack = summary?.activeRequests.filter((request) => !isScopeChangeOverdue(request, now));

  return (
    <Card className="w-full max-w-full min-w-0 space-y-3 break-words wrap-anywhere">
      <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-start sm:justify-between sm:gap-x-4 md:gap-x-6">
        <div className="min-w-0">
          <h3 className="text-base font-semibold">Scope change SLA</h3>
          <p className="mt-1 text-sm text-muted">
            Track time-in-state and escalate overdue scope change decisions.
          </p>
        </div>
        <Link
          to="/team/oracle"
          className="inline-flex min-h-11 min-w-0 items-center rounded px-0 text-sm font-medium text-primary underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:px-1"
        >
          Review in Oracle
        </Link>
      </div>
      {failed ? (
        <ErrorNote
          onRetry={() => {
            setFailed(false);
            setAttempt((value) => value + 1);
          }}
        >
          Could not load scope change requests.
        </ErrorNote>
      ) : !summary ? (
        <Skeleton label="Loading scope change requests" />
      ) : summary.total === 0 ? (
        <EmptyNote>No scope change requests yet.</EmptyNote>
      ) : (
        <>
          <div className="flex min-w-0 flex-wrap items-center gap-1.5 sm:gap-2">
            <Badge tone={summary.overdue > 0 ? 'danger' : 'success'} wrap>
              {summary.overdue > 0
                ? `${summary.overdue} overdue — escalation required`
                : 'No overdue scope changes'}
            </Badge>
            <span className="text-sm text-muted">
              {summary.active} active · {summary.total} total
            </span>
          </div>
          {summary.overdue > 0 && (
            <SlaRequestList requests={summary.overdueRequests} overdue now={now} />
          )}
          {onTrack && onTrack.length > 0 && (
            <SlaRequestList requests={onTrack} overdue={false} now={now} />
          )}
          {summary.active === 0 && <EmptyNote>No active scope change requests.</EmptyNote>}
        </>
      )}
    </Card>
  );
}
