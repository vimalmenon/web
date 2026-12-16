import { useCallback, useEffect, useState } from 'react';
import { ChevronDown, LayoutGrid, Plus } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import CaptureStatusPanel from '../components/CaptureStatusPanel';
import {
  Badge,
  Button,
  Card,
  EmptyNote,
  ErrorNote,
  PageHeader,
  PONav,
  Skeleton,
} from '../components/ui';
import { isRollupStale, pctOf, toFeatureProgress } from '../lib/featureProgress';
import { getStoryFeatureStories, getStoryFeaturesRollup } from '../lib/helios';
import type { StoryFeatureStory, StoryFeaturesRollup } from '../lib/helios';
import { STATE_TONE } from '../lib/po';

function progressTone(pct: number): string {
  if (pct === 100) return 'bg-success';
  if (pct >= 50) return 'bg-primary';
  if (pct > 0) return 'bg-warning';
  return 'bg-surface-muted';
}

function FeatureCard({
  feature,
  done,
  total,
  pct,
  disabled = false,
}: {
  feature: string;
  done: number;
  total: number;
  pct: number;
  disabled?: boolean;
}) {
  const [stories, setStories] = useState<StoryFeatureStory[] | null>(null);
  const [loadingStories, setLoadingStories] = useState(false);
  const [storiesError, setStoriesError] = useState(false);

  const loadStories = async () => {
    if (stories !== null || loadingStories) return;
    setLoadingStories(true);
    setStoriesError(false);
    try {
      setStories(await getStoryFeatureStories(feature));
    } catch {
      setStoriesError(true);
    } finally {
      setLoadingStories(false);
    }
  };

  return (
    <Card>
      <details
        className="group"
        onToggle={(event) => {
          if (disabled) {
            event.currentTarget.open = false;
            return;
          }
          if (event.currentTarget.open) void loadStories();
        }}
      >
        <summary
          aria-disabled={disabled || undefined}
          className="flex min-h-11 cursor-pointer list-none items-center gap-2 text-sm [&::-webkit-details-marker]:hidden"
        >
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <h3 className="break-words text-sm font-semibold text-foreground">{feature}</h3>
              <Badge>{`${pct}%`}</Badge>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted">
              <span>
                {done} of {total} complete
              </span>
              <span className="font-medium">{pct}%</span>
            </div>

            <div
              role="progressbar"
              aria-label={`${feature} completion`}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={pct}
              className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-surface-muted"
            >
              <div
                className={`h-full rounded-full ${progressTone(pct)}`}
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
          <ChevronDown
            aria-hidden
            className="h-4 w-4 shrink-0 text-muted transition-transform group-open:rotate-180"
          />
        </summary>

        <div className="mt-3">
          {loadingStories ? (
            <Skeleton rows={3} />
          ) : storiesError ? (
            <ErrorNote onRetry={() => void loadStories()}>Could not load stories.</ErrorNote>
          ) : stories && stories.length === 0 ? (
            <EmptyNote>No stories.</EmptyNote>
          ) : (
            stories && (
              <ul className="mt-3 space-y-1">
                {stories.map((story) => (
                  <li
                    key={story.identifier}
                    className="flex w-full flex-col gap-1 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <span className="break-all font-mono text-xs text-foreground">
                        {story.identifier}
                      </span>
                      <span className="ml-2 break-words text-sm text-muted">{story.title}</span>
                    </div>
                    <Badge
                      tone={STATE_TONE[story.state] ?? 'neutral'}
                      className="px-1.5 py-0 text-[10px] shrink-0"
                    >
                      {story.state}
                    </Badge>
                  </li>
                ))}
              </ul>
            )
          )}
        </div>
      </details>
    </Card>
  );
}

export default function PoOverviewPage() {
  const navigate = useNavigate();
  const [rollup, setRollup] = useState<StoryFeaturesRollup | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshFailed, setRefreshFailed] = useState(false);
  const [now, setNow] = useState(Date.now());

  const load = useCallback(async (isRefresh: boolean) => {
    if (isRefresh) {
      setRefreshing(true);
      setRefreshFailed(false);
    } else {
      setLoading(true);
      setError(false);
    }

    try {
      setRollup(await getStoryFeaturesRollup());
    } catch {
      if (isRefresh) {
        setRefreshFailed(true);
      } else {
        setError(true);
      }
    } finally {
      if (isRefresh) {
        setRefreshing(false);
      } else {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    void load(false);
  }, [load]);

  useEffect(() => {
    const interval = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(interval);
  }, []);

  const stale = rollup ? isRollupStale(rollup.computed_at, rollup.stale_after_minutes, now) : false;

  const featureProgress = rollup
    ? toFeatureProgress(rollup.features).filter((f) => f.total > 0)
    : [];

  return (
    <div className="mx-auto w-full">
      <PONav />
      <PageHeader
        title="Overview"
        description="What's shipped per product area."
        actions={
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
            <Button
              variant="primary"
              className="w-full sm:w-auto"
              onClick={() => navigate('/product-owner/create')}
            >
              <Plus aria-hidden className="h-4 w-4" />
              New story
            </Button>
            <Button
              variant="outline"
              className="w-full sm:w-auto"
              onClick={() => navigate('/features')}
            >
              <LayoutGrid aria-hidden className="h-4 w-4" />
              Feature catalog
            </Button>
          </div>
        }
      />

      {loading ? (
        <Card className="mt-6">
          <Skeleton rows={6} />
        </Card>
      ) : error ? (
        <ErrorNote onRetry={() => void load(false)}>Could not load the rollup.</ErrorNote>
      ) : rollup?.total_stories === 0 ? (
        <EmptyNote>No backlog items.</EmptyNote>
      ) : rollup ? (
        <>
          {stale && (
            <Card as="section" className="mb-6">
              <div
                role="status"
                className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p>This progress data is stale.</p>
                  {rollup.computed_at && (
                    <p className="mt-1 text-xs text-muted">
                      Last refreshed {new Date(rollup.computed_at).toLocaleString()}
                    </p>
                  )}
                  {refreshFailed && (
                    <p role="alert" className="mt-1 text-sm text-danger">
                      Refresh failed — showing the last known data.
                    </p>
                  )}
                </div>
                <Button
                  variant="primary"
                  className="w-full sm:w-auto"
                  aria-label="Refresh rollup"
                  disabled={refreshing}
                  onClick={() => void load(true)}
                >
                  Refresh rollup
                </Button>
              </div>
            </Card>
          )}

          {featureProgress.length > 0 ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {featureProgress.map((f) => (
                <FeatureCard key={f.feature} {...f} disabled={stale} />
              ))}
            </div>
          ) : (
            <EmptyNote>No features yet.</EmptyNote>
          )}
          {rollup.unclassified.total > 0 && (
            <section className="mt-6">
              <h2 className="mb-3 text-sm font-semibold text-foreground">Unclassified</h2>
              <FeatureCard
                feature={rollup.unclassified.feature}
                done={rollup.unclassified.done}
                total={rollup.unclassified.total}
                pct={pctOf(rollup.unclassified.done, rollup.unclassified.total)}
                disabled={stale}
              />
            </section>
          )}
        </>
      ) : null}
      <CaptureStatusPanel />
    </div>
  );
}
