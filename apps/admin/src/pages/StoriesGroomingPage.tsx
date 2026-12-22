import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ProfileScopeNotice } from '../components/ProfileScopeNotice';
import {
  Badge,
  Button,
  Card,
  EmptyNote,
  ErrorNote,
  PageHeader,
  Skeleton,
  StoriesNav,
  StoryRow,
} from '../components/ui';
import { useProductOwnerData } from '../context/ProductOwnerDataContext';
import { applySplitItems, fetchSplitPreview, type ProposedSplitItem } from '../lib/api';
import { getGroomingStatus, type GroomingStatusSummary } from '../lib/helios';
import { STATE_TONE, STORY_STATE } from '../lib/po';
import { filterStoriesForProfile, usePageProfile } from '../lib/profileScope';

export const SMALL_SCOPE_THRESHOLD = 5;
export const SPLIT_PREVIEW_WARNING_THRESHOLD = SMALL_SCOPE_THRESHOLD;

type SplitPreview =
  { status: 'loading' | 'error' } | { status: 'ready'; proposed: ProposedSplitItem[] };
type SplitDecision = 'accepted' | 'rejected';

function hasValidGroomingStatus(
  status: GroomingStatusSummary | null
): status is GroomingStatusSummary {
  return (
    status !== null &&
    typeof status === 'object' &&
    [status.promoted, status.flagged, status.split].every(
      (count) => typeof count === 'number' && Number.isFinite(count)
    )
  );
}

export function StoriesGroomingPage() {
  const scope = usePageProfile();
  const { profile } = scope;
  const { backlog, loadingBacklog, backlogLoadError, refreshBacklog } = useProductOwnerData();
  const groomingStories = filterStoriesForProfile(
    backlog.filter((story) => story.state === STORY_STATE.GROOMING),
    scope.error ? '' : profile
  );
  const countLabel = `${groomingStories.length} ${groomingStories.length === 1 ? 'story' : 'stories'} in ${STORY_STATE.GROOMING}`;
  const [status, setStatus] = useState<GroomingStatusSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [preview, setPreview] = useState<SplitPreview>({ status: 'loading' });
  const [previewRetry, setPreviewRetry] = useState(0);
  const [decisions, setDecisions] = useState<Record<number, SplitDecision>>({});
  const [applying, setApplying] = useState<'all' | 'selected' | null>(null);
  const [applyMessage, setApplyMessage] = useState('');
  const [applyError, setApplyError] = useState<string | null>(null);
  const proposed = preview.status === 'ready' ? preview.proposed : [];
  const decisionFor = (index: number): SplitDecision => decisions[index] ?? 'accepted';
  const acceptedItems = proposed.filter((_, index) => decisionFor(index) === 'accepted');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    getGroomingStatus(profile)
      .then((summary) => {
        if (cancelled) return;
        setStatus(summary);
        setError(false);
      })
      .catch(() => {
        if (cancelled) return;
        setStatus(null);
        setError(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [profile]);

  useEffect(() => {
    let cancelled = false;
    fetchSplitPreview().then(
      (items) => {
        if (cancelled) return;
        setPreview({ status: 'ready', proposed: items });
        setDecisions({});
        setApplyError(null);
        setApplyMessage('');
      },
      () => {
        if (!cancelled) setPreview({ status: 'error' });
      }
    );
    return () => {
      cancelled = true;
    };
  }, [previewRetry]);

  function setDecision(index: number, decision: SplitDecision) {
    setDecisions((current) => ({ ...current, [index]: decision }));
  }

  async function handleApply(mode: 'all' | 'selected') {
    const items = mode === 'all' ? proposed : acceptedItems;
    setApplying(mode);
    setApplyError(null);
    setApplyMessage(
      mode === 'all' ? 'Applying all proposed sub-stories...' : 'Applying selected sub-stories...'
    );
    try {
      const result = await applySplitItems(items);
      const created = Array.isArray(result.created)
        ? result.created.map(String)
        : Array.isArray(result.identifiers)
          ? result.identifiers.map(String)
          : [];
      const existing = Array.isArray(result.existing) ? result.existing.map(String) : [];
      const parts = [
        `Applied ${created.length} ${created.length === 1 ? 'sub-story' : 'sub-stories'}`,
      ];
      if (created.length) parts.push(created.join(', '));
      if (existing.length) parts.push(`already existed: ${existing.join(', ')}`);
      setApplyMessage(`${parts.join(' - ')}.`);
    } catch (error) {
      const detail = error instanceof Error ? error.message : 'Unknown error';
      setApplyError(detail);
      setApplyMessage(`Apply failed: ${detail}`);
    } finally {
      setApplying(null);
    }
  }

  return (
    <div className="mx-auto min-w-0 w-full max-w-full">
      <StoriesNav />
      <PageHeader
        title={STORY_STATE.GROOMING}
        description="Stories awaiting grooming before they are ready for planning."
      />
      <ProfileScopeNotice
        profile={profile}
        label={scope.label}
        mode={scope.error ? 'fallback' : 'scoped'}
        note={scope.error ?? scope.notice}
      />
      {loading ? (
        <div className="mb-3">
          <Skeleton rows={2} label="Loading latest grooming pass summary" />
        </div>
      ) : hasValidGroomingStatus(status) ? (
        <section
          aria-label="Latest grooming pass summary"
          className="mb-3 rounded-card border border-border bg-surface p-3"
        >
          <h2 className="mb-2 break-words wrap-anywhere text-sm font-semibold text-foreground">
            Latest grooming pass
          </h2>
          <dl className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <dt className="text-xs text-muted">Promoted</dt>
              <dd className="text-lg font-semibold text-foreground">{status.promoted}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Flagged</dt>
              <dd className="text-lg font-semibold text-foreground">{status.flagged}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Split</dt>
              <dd className="text-lg font-semibold text-foreground">{status.split}</dd>
            </div>
          </dl>
        </section>
      ) : (
        <>
          <ErrorNote>
            Grooming pass summary unavailable
            {error ? ' (status endpoint error)' : ' (no pass reported yet)'}.
          </ErrorNote>
          <div className="mb-3">
            <EmptyNote>
              Follow-up: check the hestia grooming status endpoint and rerun the grooming pass to
              populate promoted, flagged, and split counts.
            </EmptyNote>
          </div>
        </>
      )}
      <p className="mb-4 text-sm text-muted" aria-live="polite">
        {countLabel}
      </p>
      {backlogLoadError ? (
        <ErrorNote onRetry={refreshBacklog}>Could not load the backlog.</ErrorNote>
      ) : loadingBacklog && backlog.length === 0 ? (
        <Card>
          <Skeleton />
        </Card>
      ) : groomingStories.length === 0 ? (
        <>
          <EmptyNote>No stories awaiting grooming right now.</EmptyNote>
          {!scope.error && <EmptyNote>No Grooming stories for {scope.label} yet.</EmptyNote>}
        </>
      ) : (
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {groomingStories.map((story) => (
            <Card as="li" key={story.identifier} className="min-w-0 break-words space-y-2">
              <Link
                to={`/stories/${encodeURIComponent(story.identifier)}`}
                className="block min-h-11 min-w-0 break-words rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <StoryRow
                  identifier={story.identifier}
                  title={story.title}
                  description={story.description}
                  priority={story.priority}
                  labels={story.labels}
                  createdAt={story.created_at}
                  createdBy={story.created_by?.trim() || 'Unknown'}
                  startedAt={story.started_at}
                  completedAt={story.completed_at}
                  groomingStartedAt={story.grooming_started_at}
                  groomingCompletedAt={story.grooming_completed_at}
                  agent={story.finished_by_agent ?? story.picked_by_agent}
                  left={
                    <Badge tone={STATE_TONE[STORY_STATE.GROOMING]} className="shrink-0">
                      {STORY_STATE.GROOMING}
                    </Badge>
                  }
                />
              </Link>
            </Card>
          ))}
        </ul>
      )}
      <section aria-labelledby="split-preview-heading" className="mt-6 min-w-0">
        <header className="mb-3 flex min-w-0 flex-wrap items-center justify-between gap-2 break-words">
          <h2 id="split-preview-heading" className="min-w-0 text-base font-semibold">
            Proposed split preview
          </h2>
          {preview.status === 'ready' && (
            <Badge tone={proposed.length > SMALL_SCOPE_THRESHOLD ? 'warning' : 'neutral'} wrap>
              Proposed split: {proposed.length}{' '}
              {proposed.length === 1 ? 'sub-story' : 'sub-stories'}
            </Badge>
          )}
        </header>
        {preview.status === 'loading' ? (
          <Card>
            <Skeleton rows={3} label="Loading split preview" />
          </Card>
        ) : preview.status === 'error' ? (
          <ErrorNote
            onRetry={() => {
              setPreview({ status: 'loading' });
              setPreviewRetry((retry) => retry + 1);
            }}
          >
            Could not load split preview.
          </ErrorNote>
        ) : proposed.length === 0 ? (
          <EmptyNote>No proposed splits right now.</EmptyNote>
        ) : (
          <>
            <ul className="grid grid-cols-1 gap-3">
              {proposed.map((item, index) => {
                const accepted = decisionFor(index) === 'accepted';
                return (
                  <Card as="li" key={index} className="min-w-0 break-words space-y-2">
                    <div className="flex items-start gap-2">
                      <h3 className="min-w-0 flex-1 break-words wrap-anywhere font-semibold">
                        {item.title}
                      </h3>
                      <Badge tone="info" size="md">
                        {item.size}
                      </Badge>
                    </div>
                    <p className="min-w-0 break-words text-sm text-muted">
                      Parent group: {item.parent_group}
                    </p>
                    <div className="flex min-w-0 flex-wrap items-center gap-2">
                      <Button
                        type="button"
                        variant={accepted ? 'primary' : 'outline'}
                        className="min-h-11 min-w-11"
                        aria-label={`Accept ${item.title}`}
                        aria-pressed={accepted}
                        disabled={applying !== null}
                        onClick={() => setDecision(index, 'accepted')}
                      >
                        Accept
                      </Button>
                      <Button
                        type="button"
                        variant={accepted ? 'outline' : 'primary'}
                        className="min-h-11 min-w-11"
                        aria-label={`Reject ${item.title}`}
                        aria-pressed={!accepted}
                        disabled={applying !== null}
                        onClick={() => setDecision(index, 'rejected')}
                      >
                        Reject
                      </Button>
                      <Badge tone={accepted ? 'success' : 'danger'}>
                        {accepted ? 'Accepted' : 'Rejected'}
                      </Badge>
                    </div>
                  </Card>
                );
              })}
            </ul>
            <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center">
              <Button
                type="button"
                variant="outline"
                className="w-full sm:w-auto focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                disabled={applying !== null}
                aria-busy={applying === 'all'}
                onClick={() => handleApply('all')}
              >
                {applying === 'all' ? 'Applying all...' : 'Apply all'}
              </Button>
              <Button
                type="button"
                variant="primary"
                className="w-full sm:w-auto focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                disabled={applying !== null || acceptedItems.length === 0}
                aria-busy={applying === 'selected'}
                onClick={() => handleApply('selected')}
              >
                {applying === 'selected' ? 'Applying selected...' : 'Apply selected'}
              </Button>
            </div>
            {applyError !== null && (
              <div className="mt-3">
                <ErrorNote>Could not apply split items: {applyError}</ErrorNote>
              </div>
            )}
          </>
        )}
        <p aria-live="polite" className="mt-3 min-w-0 break-words text-sm text-muted">
          {applyMessage}
        </p>
      </section>
    </div>
  );
}

export default StoriesGroomingPage;
