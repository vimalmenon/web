import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Badge,
  Card,
  EmptyNote,
  ErrorNote,
  PageHeader,
  Skeleton,
  StoriesNav,
  StoryRow,
} from '../components/ui';
import { useProductOwnerData } from '../context/ProductOwnerDataContext';
import { fetchSplitPreview, type ProposedSplitItem } from '../lib/api';
import { getGroomingStatus, type GroomingStatusSummary } from '../lib/helios';
import { STATE_TONE } from '../lib/po';

export const SMALL_SCOPE_THRESHOLD = 5;
export const SPLIT_PREVIEW_WARNING_THRESHOLD = SMALL_SCOPE_THRESHOLD;

type SplitPreview =
  { status: 'loading' | 'error' } | { status: 'ready'; proposed: ProposedSplitItem[] };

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
  const { backlog, loadingBacklog, backlogLoadError, refreshBacklog } = useProductOwnerData();
  const groomingStories = backlog.filter((story) => story.state === 'Grooming');
  const countLabel = `${groomingStories.length} ${groomingStories.length === 1 ? 'story' : 'stories'} in Grooming`;
  const [status, setStatus] = useState<GroomingStatusSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [preview, setPreview] = useState<SplitPreview>({ status: 'loading' });
  const [previewRetry, setPreviewRetry] = useState(0);
  const proposed = preview.status === 'ready' ? preview.proposed : [];

  useEffect(() => {
    let cancelled = false;
    getGroomingStatus()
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
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetchSplitPreview().then(
      (items) => {
        if (!cancelled) setPreview({ status: 'ready', proposed: items });
      },
      () => {
        if (!cancelled) setPreview({ status: 'error' });
      }
    );
    return () => {
      cancelled = true;
    };
  }, [previewRetry]);

  return (
    <div className="mx-auto min-w-0 w-full max-w-full">
      <StoriesNav />
      <PageHeader
        title="Grooming"
        description="Stories awaiting grooming before they are ready for planning."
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
        <EmptyNote>No stories awaiting grooming right now.</EmptyNote>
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
                    <Badge tone={STATE_TONE['Grooming']} className="shrink-0">
                      Grooming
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
          <ul className="grid grid-cols-1 gap-3">
            {proposed.map((item, index) => (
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
              </Card>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

export default StoriesGroomingPage;
