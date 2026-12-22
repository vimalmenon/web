import { useEffect, useRef, useState } from 'react';
import {
  createScopeChangeStories,
  getScopeChangeDecisions,
  getScopeChangeImpact,
  getScopeChangeRequest,
  listScopeChangeRequests,
  resolveScopeChangeDuplicate,
  ScopeTransitionError,
  transitionScopeChangeRequest,
  type ScopeChangeDuplicateCandidate,
  type ScopeChangeDuplicateResolution,
  type ScopeChangeIntakeConflict,
  type ScopeChangeLinkedStory,
  type ScopeChangeRequestRecord,
  type ScopeChangeStoryInput,
  type ScopeDecisionRecord,
  type ScopeImpactPreview,
} from '../lib/oracle';
import { profileLabel } from '../lib/profileLabels';
import {
  ACTIVE_SCOPE_SLA_STATUSES,
  formatSlaDuration,
  getScopeChangeTimeInStateSeconds,
  isScopeChangeOverdue,
  normalizeScopeChangeStatus,
} from '../lib/scopeChangeSla';
import {
  Badge,
  Button,
  Card,
  EmptyNote,
  ErrorNote,
  Input,
  Select,
  Skeleton,
  Textarea,
  type Tone,
} from './ui';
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

type StoryDraft = { key: number; title: string; description: string; priority: number };

const newStoryDraft = (key: number): StoryDraft => ({
  key,
  title: '',
  description: '',
  priority: 3,
});

const priorityOptions = [
  { value: '1', label: '1 — Urgent' },
  { value: '2', label: '2 — High' },
  { value: '3', label: '3 — Medium' },
  { value: '4', label: '4 — Low' },
];

function LinkedStories({ stories }: { stories: ScopeChangeLinkedStory[] }) {
  return (
    <Card className="min-w-0">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="text-base font-semibold">Linked stories</h3>
        <Badge>{stories.length} linked</Badge>
      </div>
      {stories.length === 0 ? (
        <div className="mt-3">
          <EmptyNote>No linked stories yet.</EmptyNote>
        </div>
      ) : (
        <ul className="mt-3 space-y-2">
          {stories.map((story) => (
            <li
              key={story.identifier}
              className="min-w-0 rounded border border-border bg-surface-muted/30 p-3"
            >
              <div className="flex min-w-0 flex-wrap items-center gap-2">
                <a
                  href={story.url || `/stories/${encodeURIComponent(story.identifier)}`}
                  className="min-w-0 break-words font-medium text-primary underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  {story.identifier}
                </a>
                {typeof story.priority === 'number' && <Badge>P{story.priority}</Badge>}
              </div>
              {story.title && (
                <p className="mt-1 break-words text-sm text-foreground">{story.title}</p>
              )}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

function IntakeFlags({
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

function RequestSla({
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

function ImpactPreview({
  impact,
  loading,
  error,
  onRetry,
}: {
  impact: ScopeImpactPreview | null;
  loading: boolean;
  error: boolean;
  onRetry: () => void;
}) {
  const allocation = impact?.allocation_impact ?? null;
  const sprint = impact?.active_sprint ?? null;

  return (
    <Card className="mt-4 min-w-0">
      <h4 className="break-words text-base font-semibold">Impact preview</h4>
      <p className="mt-1 break-words text-sm text-muted">
        Simulated effect on PO allocation percentages, active sprint capacity, and feature rollups
        before applying this change.
      </p>

      {loading ? (
        <div className="mt-3">
          <Skeleton rows={4} />
        </div>
      ) : error ? (
        <div className="mt-3">
          <ErrorNote onRetry={onRetry}>Could not load the impact preview.</ErrorNote>
        </div>
      ) : !impact ? (
        <div className="mt-3">
          <EmptyNote>No impact preview available.</EmptyNote>
        </div>
      ) : (
        <div className="mt-3 space-y-4">
          <section aria-label="Impact warnings" className="min-w-0">
            <h5 className="break-words text-sm font-semibold">Conflicts and warnings</h5>
            {impact.warnings.length === 0 ? (
              <p className="mt-1 break-words text-sm text-muted">
                No conflicts or over-allocation warnings.
              </p>
            ) : (
              <ul className="mt-2 space-y-2">
                {impact.warnings.map((warning, index) => (
                  <li
                    key={`${warning.kind}:${warning.feature ?? warning.profile ?? index}`}
                    className="flex min-w-0 flex-wrap items-start gap-2"
                  >
                    <Badge tone={warning.kind === 'over_allocation' ? 'warning' : 'danger'} wrap>
                      {warning.kind === 'over_allocation'
                        ? 'Over-allocation'
                        : 'Active sprint conflict'}
                    </Badge>
                    <span className="min-w-0 break-words wrap-anywhere text-sm">
                      {warning.message}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section aria-label="PO allocation impact" className="min-w-0">
            <h5 className="break-words text-sm font-semibold">PO allocation percentages</h5>
            {allocation ? (
              <>
                <p className="mt-1 break-words text-sm text-muted">
                  Active sprint stories: {allocation.total_active_stories} (untagged{' '}
                  {allocation.untagged_active_count}) · projected after change:{' '}
                  {allocation.projected_active_stories}
                </p>
                <ul className="mt-2 space-y-2">
                  {allocation.profiles.map((profile) => (
                    <li
                      key={profile.name}
                      className="min-w-0 rounded border border-border bg-surface-muted/30 p-2 text-sm"
                    >
                      <div className="flex min-w-0 flex-wrap items-center gap-2">
                        <span className="break-words font-medium">
                          {profileLabel(profile.name)}
                        </span>
                        {profile.over_allocated && (
                          <Badge tone="warning" wrap>
                            Over-allocated
                          </Badge>
                        )}
                      </div>
                      <p className="mt-1 break-words text-xs text-muted">
                        Target {profile.target_pct}% · Current {profile.current_pct}% (
                        {profile.current_count}) · Projected {profile.projected_pct}% (
                        {profile.projected_count}) · Change {profile.delta_pct > 0 ? '+' : ''}
                        {profile.delta_pct}pt
                      </p>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <p className="mt-1 break-words text-sm text-muted">Allocation impact unavailable.</p>
            )}
          </section>

          <section aria-label="Active sprint capacity impact" className="min-w-0">
            <h5 className="break-words text-sm font-semibold">Active sprint capacity</h5>
            {sprint ? (
              <>
                <p className="mt-1 break-words text-sm">
                  {sprint.total_stories} active · {sprint.affected_count} affected ·{' '}
                  {sprint.remaining_capacity} remaining ({sprint.capacity_after_pct}% capacity after
                  change)
                </p>
                {sprint.affected_story_ids.length > 0 && (
                  <p className="mt-1 break-words wrap-anywhere text-sm text-muted">
                    Affected stories: {sprint.affected_story_ids.join(', ')}
                  </p>
                )}
                {Object.keys(sprint.states).length > 0 && (
                  <p className="mt-1 break-words text-xs text-muted">
                    States:{' '}
                    {Object.entries(sprint.states)
                      .map(([state, count]) => `${state} ${count}`)
                      .join(' · ')}
                  </p>
                )}
              </>
            ) : (
              <p className="mt-1 break-words text-sm text-muted">
                Active sprint impact unavailable.
              </p>
            )}
          </section>

          <section aria-label="Feature rollup impact" className="min-w-0">
            <h5 className="break-words text-sm font-semibold">Feature rollups</h5>
            {impact.rollups.length === 0 ? (
              <p className="mt-1 break-words text-sm text-muted">No feature rollups affected.</p>
            ) : (
              <ul className="mt-2 space-y-2">
                {impact.rollups.map((rollup) => (
                  <li
                    key={`${rollup.feature}:${rollup.effect}`}
                    className="min-w-0 rounded border border-border bg-surface-muted/30 p-2 text-sm"
                  >
                    <div className="flex min-w-0 flex-wrap items-center gap-2">
                      <span className="min-w-0 break-words font-medium">{rollup.feature}</span>
                      <Badge tone={rollup.effect === 'removed_from_scope' ? 'warning' : 'info'}>
                        {rollup.effect}
                      </Badge>
                    </div>
                    <p className="mt-1 break-words text-xs text-muted">
                      {rollup.done}/{rollup.total} done
                      {rollup.affected_story_ids.length > 0
                        ? ` · affected: ${rollup.affected_story_ids.join(', ')}`
                        : ''}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}
    </Card>
  );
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
  const storyKeyRef = useRef(0);
  const [storyDrafts, setStoryDrafts] = useState(() => [newStoryDraft(0)]);
  const [creatingStories, setCreatingStories] = useState(false);
  const [storyError, setStoryError] = useState<string | null>(null);
  const [duplicateReason, setDuplicateReason] = useState('');
  const [resolvingDuplicateKey, setResolvingDuplicateKey] = useState<string | null>(null);
  const [duplicateError, setDuplicateError] = useState<string | null>(null);
  const mutationPending = acting || creatingStories || resolvingDuplicateKey !== null;
  const isApproved = selected?.status === 'Approved' || selected?.status === 'approved';
  const storiesValid = storyDrafts.every((draft) => draft.title.trim().length > 0);
  const [impact, setImpact] = useState<ScopeImpactPreview | null>(null);
  const [loadingImpact, setLoadingImpact] = useState(false);
  const [impactError, setImpactError] = useState(false);
  const impactRequestId = useRef(0);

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

  const loadImpact = async (id: string) => {
    const requestId = ++impactRequestId.current;
    setLoadingImpact(true);
    setImpactError(false);
    setImpact(null);
    try {
      const next = await getScopeChangeImpact(id);
      if (requestId === impactRequestId.current) setImpact(next);
    } catch {
      if (requestId === impactRequestId.current) setImpactError(true);
    } finally {
      if (requestId === impactRequestId.current) setLoadingImpact(false);
    }
  };

  const selectRequest = async (id: string) => {
    setSelectedId(id);
    setLoadingDetail(true);
    setDetailError(false);
    setActionError(null);
    setStoryDrafts([newStoryDraft(++storyKeyRef.current)]);
    setStoryError(null);
    setDuplicateReason('');
    setDuplicateError(null);
    setImpact(null);
    setImpactError(false);
    void loadImpact(id);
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
    if (!selected || mutationPending) return;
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

  const handleResolveDuplicate = async (candidateId: string, action: 'dismiss' | 'merge') => {
    if (!selected || mutationPending) return;
    setResolvingDuplicateKey(`${candidateId}:${action}`);
    setDuplicateError(null);
    try {
      const { request, candidate_request } = await resolveScopeChangeDuplicate(
        selected.id,
        candidateId,
        action,
        { reason: duplicateReason.trim() }
      );
      setSelected(request);
      setRequests(
        (current) =>
          current &&
          current.map((item) => {
            if (item.id === request.id) return request;
            if (item.id === candidate_request?.id) return candidate_request;
            return item;
          })
      );
      setDuplicateReason('');
    } catch (error) {
      setDuplicateError(
        error instanceof Error ? error.message : 'Could not resolve duplicate flag.'
      );
    } finally {
      setResolvingDuplicateKey(null);
    }
  };

  const addStoryDraft = () => {
    const draft = newStoryDraft(++storyKeyRef.current);
    setStoryDrafts((drafts) => [...drafts, draft]);
  };

  const removeStoryDraft = (key: number) =>
    setStoryDrafts((drafts) =>
      drafts.length > 1 ? drafts.filter((draft) => draft.key !== key) : drafts
    );

  const updateStoryDraft = (key: number, fields: Partial<Omit<StoryDraft, 'key'>>) =>
    setStoryDrafts((drafts) =>
      drafts.map((draft) => (draft.key === key ? { ...draft, ...fields } : draft))
    );

  const submitStories = async () => {
    if (!selected || !isApproved || !storiesValid || mutationPending) return;
    const stories: ScopeChangeStoryInput[] = storyDrafts.map((draft) => ({
      title: draft.title.trim(),
      description: draft.description.trim(),
      priority: draft.priority,
    }));
    setCreatingStories(true);
    setStoryError(null);
    try {
      const { request } = await createScopeChangeStories(selected.id, stories);
      setSelected(request);
      setStoryDrafts([newStoryDraft(++storyKeyRef.current)]);
      setRequests(
        (current) => current && current.map((item) => (item.id === request.id ? request : item))
      );
    } catch (error) {
      setStoryError(error instanceof Error ? error.message : 'Could not create backlog stories.');
    } finally {
      setCreatingStories(false);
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
                    <RequestSla request={request} />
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
                  <RequestSla request={selected} detail />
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
                <IntakeFlags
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
              <ImpactPreview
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
              <Card className="min-w-0">
                <h3 className="break-words text-base font-semibold">Create backlog stories</h3>
                <p className="mt-1 break-words text-sm text-muted">
                  Create one or more backlog stories from this approved scope change. Each story
                  links back to {selected.id}.
                </p>
                <fieldset disabled={mutationPending} className="mt-3 min-w-0 space-y-3">
                  {storyDrafts.map((draft, index) => (
                    <div
                      key={draft.key}
                      className="min-w-0 space-y-2 rounded-lg border border-border bg-surface-muted/20 p-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h4 className="text-sm font-semibold">Story {index + 1}</h4>
                        {storyDrafts.length > 1 && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="w-full sm:w-auto"
                            aria-label={`Remove story ${index + 1}`}
                            onClick={() => removeStoryDraft(draft.key)}
                          >
                            Remove
                          </Button>
                        )}
                      </div>
                      <label
                        htmlFor={`scope-story-title-${draft.key}`}
                        className="block text-sm font-medium"
                      >
                        Title
                      </label>
                      <Input
                        id={`scope-story-title-${draft.key}`}
                        value={draft.title}
                        onChange={(event) =>
                          updateStoryDraft(draft.key, { title: event.target.value })
                        }
                        placeholder="Story title"
                        className="w-full min-w-0"
                      />
                      <label
                        htmlFor={`scope-story-description-${draft.key}`}
                        className="block text-sm font-medium"
                      >
                        Description
                      </label>
                      <Textarea
                        id={`scope-story-description-${draft.key}`}
                        value={draft.description}
                        onChange={(description) => updateStoryDraft(draft.key, { description })}
                        placeholder="Description (optional)"
                        className="py-2 pl-3"
                      />
                      <label
                        htmlFor={`scope-story-priority-${draft.key}`}
                        className="block text-sm font-medium"
                      >
                        Priority
                      </label>
                      <Select
                        id={`scope-story-priority-${draft.key}`}
                        value={String(draft.priority)}
                        onChange={(priority) =>
                          updateStoryDraft(draft.key, { priority: Number(priority) })
                        }
                        options={priorityOptions}
                        className="w-full sm:w-auto"
                      />
                    </div>
                  ))}
                  <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                    <Button variant="outline" className="w-full sm:w-auto" onClick={addStoryDraft}>
                      Add another story
                    </Button>
                    <Button
                      variant="primary"
                      className="w-full sm:w-auto"
                      disabled={!storiesValid || mutationPending}
                      onClick={() => void submitStories()}
                    >
                      {creatingStories ? 'Creating…' : 'Create backlog stories'}
                    </Button>
                  </div>
                </fieldset>
                {storyError && (
                  <div className="mt-3">
                    <ErrorNote>{storyError}</ErrorNote>
                  </div>
                )}
              </Card>
            )}
            <LinkedStories stories={selected.linked_stories ?? []} />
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
