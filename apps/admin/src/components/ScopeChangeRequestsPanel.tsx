import { useEffect, useState } from 'react';
import {
  getScopeChangeDecisions,
  getScopeChangeRequest,
  listScopeChangeRequests,
  ScopeTransitionError,
  transitionScopeChangeRequest,
  type ScopeChangeRequestRecord,
  type ScopeDecisionRecord,
} from '../lib/oracle';
import { Badge, Button, Card, EmptyNote, ErrorNote, Input, Skeleton, type Tone } from './ui';
import ScopeDecisionTimeline from './ScopeDecisionTimeline';

const transitions: Record<
  string,
  { target: string; label: string; variant: 'primary' | 'outline' }[]
> = {
  Draft: [
    { target: 'Submitted', label: 'Submit for review', variant: 'primary' },
    { target: 'Withdrawn', label: 'Withdraw', variant: 'outline' },
  ],
  Submitted: [
    { target: 'Under Review', label: 'Start review', variant: 'primary' },
    { target: 'Approved', label: 'Approve', variant: 'primary' },
    { target: 'Rejected', label: 'Reject', variant: 'outline' },
    { target: 'Withdrawn', label: 'Withdraw', variant: 'outline' },
  ],
  'Under Review': [
    { target: 'Approved', label: 'Approve', variant: 'primary' },
    { target: 'Rejected', label: 'Reject', variant: 'outline' },
    { target: 'Withdrawn', label: 'Withdraw', variant: 'outline' },
  ],
  Approved: [{ target: 'Withdrawn', label: 'Withdraw', variant: 'outline' }],
};

function statusTone(status: string): Tone {
  if (status === 'Approved') return 'success';
  if (status === 'Rejected') return 'danger';
  if (status === 'Under Review') return 'warning';
  if (status === 'Submitted') return 'info';
  return 'neutral';
}

export default function ScopeChangeRequestsPanel() {
  const [requests, setRequests] = useState<ScopeChangeRequestRecord[] | null>(null);
  const [loadingRequests, setLoadingRequests] = useState(true);
  const [listError, setListError] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selected, setSelected] = useState<ScopeChangeRequestRecord | null>(null);
  const [decisions, setDecisions] = useState<ScopeDecisionRecord[] | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [detailError, setDetailError] = useState(false);
  const [loadingDecisions, setLoadingDecisions] = useState(false);
  const [decisionsError, setDecisionsError] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [acting, setActing] = useState(false);
  const [reviewer, setReviewer] = useState('');
  const [rationale, setRationale] = useState('');

  const loadRequests = async () => {
    setLoadingRequests(true);
    setListError(false);
    try {
      const next = await listScopeChangeRequests();
      setRequests(next);
      if (selectedId === null && next.length > 0) void selectRequest(next[0].id);
    } catch {
      setListError(true);
    } finally {
      setLoadingRequests(false);
    }
  };

  const loadDecisions = async (id: string) => {
    setLoadingDecisions(true);
    setDecisionsError(false);
    try {
      setDecisions(await getScopeChangeDecisions(id));
    } catch {
      setDecisionsError(true);
    } finally {
      setLoadingDecisions(false);
    }
  };

  const selectRequest = async (id: string) => {
    setSelectedId(id);
    setLoadingDetail(true);
    setDetailError(false);
    setActionError(null);
    try {
      const [request] = await Promise.all([getScopeChangeRequest(id), loadDecisions(id)]);
      setSelected(request);
      setReviewer(request.reviewer ?? '');
      setRationale('');
    } catch {
      setDetailError(true);
      setSelected(null);
    } finally {
      setLoadingDetail(false);
    }
  };

  useEffect(() => {
    void loadRequests();
  }, []);

  const act = async (target: string) => {
    if (!selected || acting) return;
    setActing(true);
    setActionError(null);
    try {
      const result = await transitionScopeChangeRequest(selected.id, {
        to_status: target,
        reviewer: reviewer.trim() || undefined,
        rationale: rationale.trim() || undefined,
      });
      if (!result.applied) {
        setActionError(result.error || 'Could not save transition — request state is unchanged.');
      } else {
        setSelected(result.request);
        setReviewer(result.request.reviewer ?? '');
        setRationale('');
        if (result.decision) setDecisions((current) => [...(current ?? []), result.decision!]);
        await Promise.all([loadRequests(), loadDecisions(selected.id)]);
      }
    } catch (error) {
      setActionError(
        error instanceof ScopeTransitionError
          ? error.message
          : 'Could not update the scope change request.'
      );
    } finally {
      setActing(false);
    }
  };

  return (
    <section className="mt-4 min-w-0 space-y-4">
      <Card className="min-w-0">
        <h3 className="text-base font-semibold">Scope change requests</h3>
        <p className="mt-1 break-words text-sm text-muted">
          Review persisted scope change requests and their decision history.
        </p>
        {loadingRequests ? (
          <div className="mt-3">
            <Skeleton rows={3} />
          </div>
        ) : listError ? (
          <div className="mt-3">
            <ErrorNote onRetry={() => void loadRequests()}>
              Could not load scope change requests.
            </ErrorNote>
          </div>
        ) : requests?.length === 0 ? (
          <div className="mt-3">
            <EmptyNote>No scope change requests yet.</EmptyNote>
          </div>
        ) : (
          <ul className="mt-3 space-y-2">
            {requests?.map((request) => (
              <li key={request.id}>
                <button
                  type="button"
                  onClick={() => void selectRequest(request.id)}
                  aria-pressed={selectedId === request.id}
                  className={`min-h-11 w-full min-w-0 break-words rounded-lg border px-3 py-2 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                    selectedId === request.id
                      ? 'border-primary bg-primary/5'
                      : 'border-border bg-surface'
                  }`}
                >
                  <span className="flex min-w-0 flex-wrap items-center gap-2">
                    <span className="min-w-0 break-words font-medium">{request.id}</span>
                    <Badge tone={statusTone(request.status)}>{request.status}</Badge>
                    {request.reviewer && (
                      <span className="break-words text-sm text-muted">{request.reviewer}</span>
                    )}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </Card>

      {selectedId &&
        (loadingDetail ? (
          <Skeleton rows={3} />
        ) : detailError ? (
          <ErrorNote onRetry={() => void selectRequest(selectedId)}>
            Could not load scope change request.
          </ErrorNote>
        ) : selected ? (
          <>
            <Card className="min-w-0">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <h4 className="break-words text-base font-semibold">{selected.id}</h4>
                  <p className="break-words text-sm text-muted">
                    Requested by {selected.requested_by} ·{' '}
                    {selected.requested_at
                      ? new Date(selected.requested_at).toLocaleString()
                      : 'Unknown time'}
                  </p>
                  {selected.note && (
                    <p className="mt-1 break-words text-sm text-muted">{selected.note}</p>
                  )}
                </div>
                <Badge tone={statusTone(selected.status)}>{selected.status}</Badge>
              </div>
              <pre className="mt-3 max-h-40 min-w-0 overflow-y-auto whitespace-pre-wrap break-words rounded border border-border bg-surface-muted/30 p-3 text-sm text-foreground">
                {selected.proposed_scope_text}
              </pre>
              <p className="mt-3 break-words text-sm">
                Reviewer: {selected.reviewer || 'Not assigned'}
              </p>
              <div className="mt-3 space-y-3">
                <label htmlFor="scope-change-reviewer" className="block text-sm font-medium">
                  Reviewer
                </label>
                <Input
                  id="scope-change-reviewer"
                  value={reviewer}
                  onChange={(event) => setReviewer(event.target.value)}
                  placeholder="reviewer@example.com"
                  className="w-full min-w-0"
                />
                <label htmlFor="scope-change-rationale" className="block text-sm font-medium">
                  Decision rationale
                </label>
                <textarea
                  id="scope-change-rationale"
                  rows={2}
                  value={rationale}
                  onChange={(event) => setRationale(event.target.value)}
                  className="w-full min-w-0 rounded-lg border border-border bg-surface p-2 text-sm focus:border-primary focus:outline-none"
                />
              </div>
              <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                {(transitions[selected.status] ?? []).map((action) => {
                  const needsReviewer =
                    action.target === 'Approved' || action.target === 'Rejected';
                  return (
                    <Button
                      key={action.target}
                      variant={action.variant}
                      className="w-full sm:w-auto"
                      disabled={acting || (needsReviewer && !selected.reviewer)}
                      aria-describedby={
                        needsReviewer && !selected.reviewer
                          ? 'scope-change-reviewer-note'
                          : undefined
                      }
                      onClick={() => void act(action.target)}
                    >
                      {action.label}
                    </Button>
                  );
                })}
              </div>
              {transitions[selected.status]?.some((action) =>
                ['Approved', 'Rejected'].includes(action.target)
              ) &&
                !selected.reviewer && (
                  <p
                    id="scope-change-reviewer-note"
                    className="mt-2 break-words text-sm text-warning"
                  >
                    No reviewer assigned. Start a review with a reviewer before approving or
                    rejecting.
                  </p>
                )}
              {(transitions[selected.status] ?? []).length === 0 && (
                <p className="mt-3 break-words text-sm text-muted">
                  This request is final; no further transitions are available.
                </p>
              )}
              {actionError && (
                <div className="mt-3">
                  <ErrorNote>{actionError}</ErrorNote>
                </div>
              )}
            </Card>
            <ScopeDecisionTimeline
              decisions={decisions}
              loading={loadingDecisions}
              error={decisionsError}
              onRetry={() => void loadDecisions(selected.id)}
            />
          </>
        ) : null)}
    </section>
  );
}

// TODO(a11y-contrast, COM-2141): WCAG AA contrast / colour-only audit of
// ScopeChangeRequestsPanel.tsx (audit 2026-12-18). Contrast failures:
// - Selected request row `bg-primary/5` over `bg-surface` (~#f3f8f9) with
//   reviewer `text-muted` #64748b = 4.44:1 (< 4.5:1 for normal text).
// - Unselected request row and textarea `border-border` #e2e8f0 on
//   `bg-surface` #ffffff = 1.23:1 (< 3:1 UI boundary); selected row
//   border-primary #0e7490 passes (5.36:1).
// Passing: text-warning #b45309 on bg-surface 5.02:1, text-danger on
// bg-danger/5 5.97:1, text-muted on bg-surface 4.76:1.
// Colour-only signalling violation: selection of a request is conveyed visually
// only by colour/border change (`border-primary bg-primary/5` vs
// `border-border bg-surface`); aria-pressed is present for assistive tech but
// there is no non-colour visible cue (checkmark/icon/weight) for sighted users.
