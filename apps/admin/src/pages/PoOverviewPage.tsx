import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronDown, LayoutGrid, Plus } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import CaptureStatusPanel from '../components/CaptureStatusPanel';
import ComplianceSummary from '../components/ComplianceSummary';
import DuplicateReviewPanel from '../components/DuplicateReviewPanel';
import GovernanceDriftPanel from '../components/GovernanceDriftPanel';
import GovernanceHistoryPanel from '../components/GovernanceHistoryPanel';
import { ProfileScopeNotice } from '../components/ProfileScopeNotice';
import {
  Avatar,
  Badge,
  Button,
  Card,
  EmptyNote,
  ErrorNote,
  Input,
  PageHeader,
  PONav,
  Select,
  Skeleton,
  StoryRow,
} from '../components/ui';
import { isRollupStale, pctOf, toFeatureProgress } from '../lib/featureProgress';
import {
  getRecentActivity,
  getStoryFeatureStories,
  getStoryFeaturesRollup,
  getWipAging,
} from '../lib/helios';
import type {
  RecentActivityItem,
  StoryFeatureStory,
  StoryFeaturesRollup,
  WipAgingResponse,
  WipAgingSort,
} from '../lib/helios';
import { getStoryStateTone } from '../lib/po';
import { usePageProfile, type PageProfileScope } from '../lib/profileScope';

const DEFAULT_AGING_THRESHOLDS = { inProgressHours: 48, blockedHours: 24 };
const DEFAULT_AGING_SORT: WipAgingSort = 'needs_attention';

function relativeAge(iso: string | null): string {
  if (!iso) return '—';
  const parsed = Date.parse(iso);
  if (Number.isNaN(parsed)) return iso;

  const minutes = Math.floor(Math.max(0, Date.now() - parsed) / 60_000);
  if (minutes === 0) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)}h ago`;
  return `${Math.floor(minutes / 1440)}d ago`;
}

function progressTone(pct: number): string {
  if (pct === 100) return 'bg-success';
  if (pct >= 50) return 'bg-primary';
  if (pct > 0) return 'bg-warning';
  return 'bg-surface-muted';
}

function FeatureCard({
  feature,
  profile,
  done,
  total,
  pct,
  disabled = false,
}: {
  feature: string;
  profile: string;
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
      setStories(await getStoryFeatureStories(feature, profile));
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
                      tone={getStoryStateTone(story.state) ?? 'neutral'}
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
  const scope = usePageProfile();
  return <PoOverview key={scope.profile} scope={scope} />;
}

function PoOverview({ scope }: { scope: PageProfileScope }) {
  const { profile } = scope;
  const navigate = useNavigate();
  const [rollup, setRollup] = useState<StoryFeaturesRollup | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshFailed, setRefreshFailed] = useState(false);
  const [now, setNow] = useState(Date.now());
  const [recent, setRecent] = useState<
    { status: 'loading' } | { status: 'error' } | { status: 'ready'; items: RecentActivityItem[] }
  >({ status: 'loading' });
  const [aging, setAging] = useState<
    { status: 'loading' } | { status: 'error' } | { status: 'ready'; data: WipAgingResponse }
  >({ status: 'loading' });
  const [agingInProgress, setAgingInProgress] = useState(
    String(DEFAULT_AGING_THRESHOLDS.inProgressHours)
  );
  const [agingBlocked, setAgingBlocked] = useState(String(DEFAULT_AGING_THRESHOLDS.blockedHours));
  const [agingThresholds, setAgingThresholds] = useState(DEFAULT_AGING_THRESHOLDS);
  const [agingSort, setAgingSort] = useState<WipAgingSort>(DEFAULT_AGING_SORT);
  const [agingThresholdError, setAgingThresholdError] = useState<string | null>(null);
  const agingRequest = useRef(0);

  const load = useCallback(
    async (isRefresh: boolean) => {
      if (isRefresh) {
        setRefreshing(true);
        setRefreshFailed(false);
      } else {
        setLoading(true);
        setError(false);
      }

      try {
        setRollup(await getStoryFeaturesRollup(profile));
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
    },
    [profile]
  );

  useEffect(() => {
    void load(false);
  }, [load]);

  const loadRecent = useCallback(async () => {
    setRecent({ status: 'loading' });
    try {
      const items = await getRecentActivity(10, profile);
      setRecent({ status: 'ready', items });
    } catch {
      setRecent({ status: 'error' });
    }
  }, [profile]);

  useEffect(() => {
    void loadRecent();
  }, [loadRecent]);

  const loadAging = useCallback(
    async (thresholds = DEFAULT_AGING_THRESHOLDS, sort: WipAgingSort = DEFAULT_AGING_SORT) => {
      const request = ++agingRequest.current;
      setAging({ status: 'loading' });
      try {
        const data = await getWipAging({ ...thresholds, sort, profile });
        if (request === agingRequest.current) setAging({ status: 'ready', data });
      } catch {
        if (request === agingRequest.current) setAging({ status: 'error' });
      }
    },
    [profile]
  );

  useEffect(() => {
    void loadAging();
  }, [loadAging]);

  const refreshAging = () => void loadAging(agingThresholds, agingSort);

  const onApplyAgingThresholds = () => {
    const thresholds = {
      inProgressHours: Number(agingInProgress),
      blockedHours: Number(agingBlocked),
    };
    if (
      !agingInProgress.trim() ||
      !agingBlocked.trim() ||
      !Object.values(thresholds).every(
        (hours) => Number.isFinite(hours) && hours >= 0 && hours <= 8760
      )
    ) {
      setAgingThresholdError('Enter thresholds between 0 and 8760 hours.');
      return;
    }
    setAgingThresholdError(null);
    setAgingThresholds(thresholds);
    void loadAging(thresholds, agingSort);
  };

  const onAgingSortChange = (value: string) => {
    if (value === 'needs_attention' || value === 'age' || value === 'state') {
      setAgingSort(value);
      void loadAging(agingThresholds, value);
    }
  };

  useEffect(() => {
    const interval = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(interval);
  }, []);

  const stale = rollup ? isRollupStale(rollup.computed_at, rollup.stale_after_minutes, now) : false;

  const featureProgress = rollup
    ? toFeatureProgress(rollup.features).filter((f) => f.total > 0)
    : [];
  const agingSummary = aging.status === 'ready' ? aging.data.summary : null;

  return (
    <div className="mx-auto w-full">
      <PONav />
      <PageHeader
        title="Overview"
        description="What's shipped per product area."
        avatar={
          <Avatar
            src="/avatars/product-owner.jpg"
            alt="Product Owner portrait"
            initials="PO"
            size="lg"
          />
        }
        actions={
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
            <Button
              variant="primary"
              className="w-full sm:w-auto"
              onClick={() => navigate('/stories/create')}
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
      <ProfileScopeNotice
        profile={profile}
        label={scope.label}
        mode={scope.error ? 'fallback' : 'all-profile'}
        note={scope.error ?? scope.notice}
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
                <FeatureCard key={f.feature} {...f} profile={profile} disabled={stale} />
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
                profile={profile}
                done={rollup.unclassified.done}
                total={rollup.unclassified.total}
                pct={pctOf(rollup.unclassified.done, rollup.unclassified.total)}
                disabled={stale}
              />
            </section>
          )}
        </>
      ) : null}
      <ComplianceSummary />
      <section className="mt-6" aria-labelledby="wip-aging-heading">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="wip-aging-heading" className="text-lg font-semibold sm:text-xl">
            WIP &amp; blocked aging
          </h2>
          <Button size="sm" onClick={refreshAging} disabled={aging.status === 'loading'}>
            Refresh aging
          </Button>
        </div>
        <Card className="mt-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
            <label
              htmlFor="aging-in-progress-hours"
              className="flex min-w-0 flex-col gap-1 text-xs font-medium text-muted"
            >
              In Progress threshold (hours)
              <Input
                id="aging-in-progress-hours"
                type="number"
                min={0}
                max={8760}
                step="any"
                value={agingInProgress}
                onChange={(event) => setAgingInProgress(event.target.value)}
                className="w-full"
              />
            </label>
            <label
              htmlFor="aging-blocked-hours"
              className="flex min-w-0 flex-col gap-1 text-xs font-medium text-muted"
            >
              Blocked threshold (hours)
              <Input
                id="aging-blocked-hours"
                type="number"
                min={0}
                max={8760}
                step="any"
                value={agingBlocked}
                onChange={(event) => setAgingBlocked(event.target.value)}
                className="w-full"
              />
            </label>
            <Button variant="primary" size="sm" onClick={onApplyAgingThresholds}>
              Apply thresholds
            </Button>
            <label
              htmlFor="aging-sort"
              className="flex min-w-0 flex-col gap-1 text-xs font-medium text-muted"
            >
              Sort
              <Select
                id="aging-sort"
                aria-label="Aging sort"
                value={agingSort}
                onChange={onAgingSortChange}
                options={[
                  { value: 'needs_attention', label: 'Needs attention first' },
                  { value: 'age', label: 'Longest age first' },
                  { value: 'state', label: 'By state' },
                ]}
                className="w-full"
              />
            </label>
          </div>
          {agingThresholdError && (
            <p role="alert" className="mt-2 break-words text-sm text-danger">
              {agingThresholdError}
            </p>
          )}
        </Card>
        {aging.status === 'loading' ? (
          <Card className="mt-3">
            <Skeleton rows={4} />
          </Card>
        ) : aging.status === 'error' ? (
          <div className="mt-3">
            <ErrorNote onRetry={refreshAging}>Could not load the WIP aging report.</ErrorNote>
          </div>
        ) : (
          agingSummary && (
            <>
              <p className="mt-3 break-words text-sm text-muted">
                {agingSummary.total} active stories · {agingSummary.in_progress} In Progress ·{' '}
                {agingSummary.blocked} Blocked · {agingSummary.needs_attention} need attention
                {agingSummary.oldest_age_hours != null &&
                  ` · Oldest ${agingSummary.oldest_age_hours}h`}
              </p>
              <p className="break-words text-sm text-muted">
                Thresholds: In Progress {aging.data.thresholds.in_progress_hours}h · Blocked{' '}
                {aging.data.thresholds.blocked_hours}h
              </p>
              {aging.data.items.length === 0 ? (
                <div className="mt-3">
                  <EmptyNote>No In Progress or Blocked stories.</EmptyNote>
                </div>
              ) : (
                <Card className="mt-3">
                  <ul className="space-y-3">
                    {aging.data.items.map((item) => {
                      const age =
                        item.age_hours == null
                          ? 'Age unavailable'
                          : item.age_days == null
                            ? `${item.age_hours}h`
                            : `${item.age_days}d (${item.age_hours}h)`;
                      const attention = item.needs_attention
                        ? 'Needs attention'
                        : item.age_hours == null
                          ? 'Unknown'
                          : 'On track';
                      const agent =
                        item.agent === 'homelab' ||
                        item.agent === 'macbook' ||
                        item.agent === 'other'
                          ? item.agent
                          : null;
                      return (
                        <li
                          key={item.identifier}
                          className="min-w-0 border-b border-border pb-3 last:border-b-0 last:pb-0"
                        >
                          <div
                            role="group"
                            aria-label={`${item.identifier} — ${item.title}. ${item.state}, ${age}. ${attention}.`}
                          >
                            <StoryRow
                              identifier={item.identifier}
                              title={item.title}
                              state={item.state}
                              priority={item.priority}
                              agent={agent}
                              right={
                                <Badge
                                  wrap
                                  tone={
                                    item.needs_attention
                                      ? 'danger'
                                      : item.age_hours == null
                                        ? 'neutral'
                                        : 'success'
                                  }
                                  size="md"
                                >
                                  {attention}
                                </Badge>
                              }
                            />
                            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
                              <span className="min-w-0 break-words">
                                {item.age_hours == null ? age : `In state for ${age}`}
                              </span>
                              <span className="min-w-0 break-words">
                                Threshold {item.threshold_hours}h
                              </span>
                              <span className="min-w-0 break-words">
                                Since{' '}
                                {item.state_since ? (
                                  <time dateTime={item.state_since}>{item.state_since}</time>
                                ) : (
                                  '—'
                                )}
                                {item.state_since_source && ` · Source: ${item.state_since_source}`}
                              </span>
                            </div>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </Card>
              )}
            </>
          )
        )}
      </section>
      <section className="mt-6" aria-labelledby="recent-activity-heading">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="recent-activity-heading" className="text-lg font-semibold sm:text-xl">
            Recently picked / finished
          </h2>
          {recent.status === 'ready' && <Badge size="md">{recent.items.length} recent</Badge>}
        </div>
        {recent.status === 'loading' ? (
          <Card className="mt-3">
            <Skeleton rows={4} />
          </Card>
        ) : recent.status === 'error' ? (
          <div className="mt-3">
            <ErrorNote onRetry={() => void loadRecent()}>Could not load recent activity.</ErrorNote>
          </div>
        ) : recent.items.length === 0 ? (
          <div className="mt-3">
            <EmptyNote>No stories picked or finished yet.</EmptyNote>
          </div>
        ) : (
          <Card className="mt-3">
            <ul className="space-y-3">
              {recent.items.slice(0, 10).map((item) => {
                const agent = item.agent ?? item.finished_by_agent ?? item.picked_by_agent;
                const pickedAge = relativeAge(item.picked_at);
                const finishedAge = relativeAge(item.finished_at);
                return (
                  <li
                    key={item.identifier}
                    className="min-w-0 border-b border-border pb-3 last:border-b-0 last:pb-0"
                  >
                    <div
                      role="group"
                      aria-label={`${item.identifier} — ${item.title}. Picked ${pickedAge}. Finished ${finishedAge}. Agent ${agent ?? 'unknown'}.`}
                      className="min-w-0"
                    >
                      <StoryRow
                        identifier={item.identifier}
                        title={item.title}
                        state={item.state}
                        priority={item.priority}
                        agent={agent}
                        right={
                          <Badge tone={item.finished_at ? 'success' : 'info'} size="md">
                            {item.finished_at ? 'Finished' : 'Picked'}
                          </Badge>
                        }
                      />
                      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
                        <span className="min-w-0 break-words">
                          Picked:{' '}
                          {item.picked_at ? (
                            <time dateTime={item.picked_at} title={item.picked_at}>
                              {pickedAge}
                            </time>
                          ) : (
                            pickedAge
                          )}
                        </span>
                        <span className="min-w-0 break-words">
                          Finished:{' '}
                          {item.finished_at ? (
                            <time dateTime={item.finished_at} title={item.finished_at}>
                              {finishedAge}
                            </time>
                          ) : (
                            finishedAge
                          )}
                        </span>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </Card>
        )}
      </section>
      <section>
        <DuplicateReviewPanel />
      </section>
      <GovernanceDriftPanel />
      <GovernanceHistoryPanel />
      <CaptureStatusPanel />
    </div>
  );
}
