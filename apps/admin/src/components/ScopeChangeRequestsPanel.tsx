import { Badge, Button, Card, EmptyNote, ErrorNote, Input, Skeleton, type Tone } from './ui';
import ScopeDecisionTimeline from './ScopeDecisionTimeline';
import { ScopeChangeImpactPreview } from './ScopeChangeRequests/ScopeChangeImpactPreview';
import { ScopeChangeIntakeFlags } from './ScopeChangeRequests/ScopeChangeIntakeFlags';
import { ScopeChangeLinkedStories } from './ScopeChangeRequests/ScopeChangeLinkedStories';
import { ScopeChangeRequestSla } from './ScopeChangeRequests/ScopeChangeRequestSla';
import { ScopeChangeStoryCreator } from './ScopeChangeRequests/ScopeChangeStoryCreator';
import { useScopeChangeRequests } from './ScopeChangeRequests/useScopeChangeRequests';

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
  const {
    requests,
    loadingRequests,
    listError,
    selectedId,
    selected,
    decisions,
    loadingDetail,
    detailError,
    loadingDecisions,
    decisionsError,
    actionError,
    reviewer,
    setReviewer,
    rationale,
    setRationale,
    storyDrafts,
    creatingStories,
    storyError,
    duplicateReason,
    setDuplicateReason,
    resolvingDuplicateKey,
    duplicateError,
    mutationPending,
    isApproved,
    storiesValid,
    impact,
    loadingImpact,
    impactError,
    loadRequests,
    loadDecisions,
    loadImpact,
    selectRequest,
    act,
    handleResolveDuplicate,
    addStoryDraft,
    removeStoryDraft,
    updateStoryDraft,
    submitStories,
  } = useScopeChangeRequests();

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
                  disabled={creatingStories || resolvingDuplicateKey !== null}
                  aria-pressed={selectedId === request.id}
                  className={`min-h-11 w-full min-w-0 break-words rounded-lg border px-3 py-2 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                    selectedId === request.id
                      ? 'border-primary bg-primary/5'
                      : 'border-border bg-surface'
                  }`}
                >
                  <span className="flex min-w-0 flex-wrap items-center gap-2">
                    {selectedId === request.id && (
                      <span aria-hidden="true" className="text-primary">
                        ✓
                      </span>
                    )}
                    <span className="min-w-0 break-words font-medium">{request.id}</span>
                    <Badge tone={statusTone(request.status)}>{request.status}</Badge>
                    <ScopeChangeRequestSla request={request} />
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
                <div className="flex min-w-0 flex-wrap items-center gap-2">
                  <Badge tone={statusTone(selected.status)}>{selected.status}</Badge>
                  <ScopeChangeRequestSla request={selected} detail />
                </div>
              </div>
              <pre className="mt-3 max-h-40 min-w-0 overflow-y-auto whitespace-pre-wrap break-words rounded border border-border bg-surface-muted/30 p-3 text-sm text-foreground">
                {selected.proposed_scope_text}
              </pre>
              <p className="mt-3 break-words text-sm">
                Reviewer: {selected.reviewer || 'Not assigned'}
              </p>
              {(Array.isArray(selected.duplicate_candidates) ||
                Array.isArray(selected.conflicts) ||
                Array.isArray(selected.duplicate_resolutions)) && (
                <ScopeChangeIntakeFlags
                  duplicates={selected.duplicate_candidates ?? []}
                  conflicts={selected.conflicts ?? []}
                  resolutions={selected.duplicate_resolutions ?? []}
                  reason={duplicateReason}
                  onReasonChange={setDuplicateReason}
                  resolvingKey={resolvingDuplicateKey}
                  disabled={mutationPending}
                  error={duplicateError}
                  onDismiss={(id) => void handleResolveDuplicate(id, 'dismiss')}
                  onMerge={(id) => void handleResolveDuplicate(id, 'merge')}
                />
              )}
              <ScopeChangeImpactPreview
                impact={impact}
                loading={loadingImpact}
                error={impactError}
                onRetry={() => void loadImpact(selected.id)}
              />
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
                      disabled={mutationPending || (needsReviewer && !selected.reviewer)}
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
            {isApproved && (
              <ScopeChangeStoryCreator
                requestId={selected.id}
                storyDrafts={storyDrafts}
                creatingStories={creatingStories}
                storyError={storyError}
                storiesValid={storiesValid}
                mutationPending={mutationPending}
                onAddDraft={addStoryDraft}
                onRemoveDraft={removeStoryDraft}
                onUpdateDraft={updateStoryDraft}
                onSubmit={() => void submitStories()}
              />
            )}
            <ScopeChangeLinkedStories stories={selected.linked_stories ?? []} />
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

// WCAG AA contrast verified (COM-4035): palette tokens and solid tone borders meet AA (normal text >= 4.5:1; UI boundaries >= 3:1).
