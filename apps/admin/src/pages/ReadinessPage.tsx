import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Ban,
  CheckCircle2,
  Layers3,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { getBurndown, getReadiness, transitionStory } from '../lib/helios';
import type { Burndown, Readiness, ReadinessStory } from '../lib/helios';
import {
  Badge,
  Button,
  Card,
  EmptyNote,
  ErrorNote,
  PageHeader,
  Skeleton,
  StoriesNav,
} from '../components/ui';
import {
  buildBurndownXTicks,
  buildBurndownYTicks,
  burndownBounds,
  localIsoDate,
  sevenDayWindow,
  validateBurndownStart,
} from '../lib/burndownWindow';
import { PRIORITY_TONE, STORY_STATE, priorityLabel } from '../lib/po';

export type BurndownPreset = 'default' | '7d' | 'custom';

function ReadinessPage() {
  const navigate = useNavigate();
  const [readiness, setReadiness] = useState<Readiness | null>(null);
  const [burndown, setBurndown] = useState<Burndown | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [movingId, setMovingId] = useState<string | null>(null);
  const [burndownLoading, setBurndownLoading] = useState(true);
  const [burndownError, setBurndownError] = useState<string | null>(null);
  const [activeStart, setActiveStart] = useState<string | null>(null);
  const [pendingStart, setPendingStart] = useState('');
  const [activePreset, setActivePreset] = useState<BurndownPreset>('default');
  const latestBurndownRequest = useRef<{ start: string | null } | null>(null);
  const todayIso = localIsoDate(new Date());

  const refreshReadiness = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setReadiness(await getReadiness());
    } catch {
      setError('Could not reach the product-owner backend.');
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshBurndown = useCallback(async (start: string | null) => {
    const request = { start };
    latestBurndownRequest.current = request;
    setBurndownLoading(true);
    setBurndownError(null);
    try {
      const data = await (start === null ? getBurndown() : getBurndown({ start }));
      if (latestBurndownRequest.current === request) setBurndown(data);
    } catch (err) {
      if (latestBurndownRequest.current !== request) return;
      setBurndown(null);
      setBurndownError(
        err instanceof Error && /\b(?:dates?|start(?:_date)?)\b/i.test(err.message)
          ? err.message
          : 'Could not reach the product-owner backend.'
      );
    } finally {
      if (latestBurndownRequest.current === request) setBurndownLoading(false);
    }
  }, []);

  const selectBurndownWindow = (start: string | null, preset: BurndownPreset) => {
    setPendingStart(start ?? '');
    setActiveStart(start);
    setActivePreset(preset);
    void refreshBurndown(start);
  };

  const onMove = useCallback(
    async (identifier: string, state: string) => {
      setMovingId(identifier);
      try {
        await transitionStory(identifier, state);
        await Promise.all([
          refreshReadiness(),
          refreshBurndown(latestBurndownRequest.current?.start ?? null),
        ]);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Story transition failed.');
      } finally {
        setMovingId(null);
      }
    },
    [refreshBurndown, refreshReadiness]
  );

  useEffect(() => {
    void refreshReadiness();
    void refreshBurndown(null);
    return () => {
      latestBurndownRequest.current = null;
    };
  }, [refreshBurndown, refreshReadiness]);

  return (
    <div className="mx-auto min-w-0 w-full max-w-full">
      <StoriesNav />
      <PageHeader
        title="Readiness"
        description="Backlog health — which stories are ready to be picked up, and what's blocking the rest."
        actions={
          <div className="flex flex-col gap-2 sm:flex-row">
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
              size="sm"
              onClick={() => {
                void refreshReadiness();
                void refreshBurndown(activeStart);
              }}
              disabled={loading}
            >
              <RefreshCw aria-hidden className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              {loading ? 'Refreshing…' : 'Refresh'}
            </Button>
          </div>
        }
      />

      {error && (
        <ErrorNote
          onRetry={() => {
            void refreshReadiness();
            void refreshBurndown(activeStart);
          }}
        >
          {error}
        </ErrorNote>
      )}

      {loading && !readiness ? (
        <Card className="mt-6">
          <Skeleton rows={7} />
        </Card>
      ) : !readiness ? (
        <div className="mt-6">
          <EmptyNote>
            No readiness data yet — the Product Owner has no active stories to assess.
          </EmptyNote>
        </div>
      ) : (
        <>
          <div className="mt-6 grid grid-cols-1 gap-2 sm:grid-cols-3">
            <SummaryCard label="Total" value={readiness.summary.total} icon={Layers3} />
            <SummaryCard
              label="Ready"
              value={readiness.summary.ready}
              icon={CheckCircle2}
              tone="success"
            />
            <SummaryCard
              label="Needs work"
              value={readiness.summary.needs_work}
              icon={AlertTriangle}
              tone="warning"
            />
          </div>

          <BurndownCard
            burndown={burndown}
            loading={burndownLoading}
            error={burndownError}
            todayIso={todayIso}
            pendingStart={pendingStart}
            activePreset={activePreset}
            onStartChange={setPendingStart}
            onSelect={selectBurndownWindow}
            onRetry={() => void refreshBurndown(activeStart)}
          />

          {readiness.stories.length === 0 ? (
            <div className="mt-3">
              <EmptyNote>
                No active stories in the backlog. When the Product Owner adds stories, their
                readiness will show here.
              </EmptyNote>
            </div>
          ) : (
            <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-4">
              {[
                {
                  name: STORY_STATE.BACKLOG,
                  matches: (story: ReadinessStory) =>
                    [STORY_STATE.BACKLOG, STORY_STATE.TODO, STORY_STATE.PENDING].some(
                      (state) => state === story.state
                    ),
                  actions: (identifier: string): StoryAction[] => [
                    {
                      label: 'Mark ready',
                      icon: ArrowRight,
                      onClick: () => void onMove(identifier, STORY_STATE.READY),
                    },
                  ],
                },
                {
                  name: STORY_STATE.READY,
                  matches: (story: ReadinessStory) => story.state === STORY_STATE.READY,
                  actions: (identifier: string): StoryAction[] => [
                    {
                      label: 'Start working',
                      icon: Play,
                      onClick: () => void onMove(identifier, STORY_STATE.IN_PROGRESS),
                    },
                    {
                      label: 'Block',
                      icon: Ban,
                      onClick: () => void onMove(identifier, STORY_STATE.BLOCKED),
                    },
                  ],
                },
                {
                  name: STORY_STATE.IN_PROGRESS,
                  matches: (story: ReadinessStory) => story.state === STORY_STATE.IN_PROGRESS,
                  actions: (identifier: string): StoryAction[] => [
                    {
                      label: 'Block',
                      icon: Ban,
                      onClick: () => void onMove(identifier, STORY_STATE.BLOCKED),
                    },
                    {
                      label: 'Submit for review',
                      icon: ArrowRight,
                      onClick: () => void onMove(identifier, STORY_STATE.IN_REVIEW),
                    },
                  ],
                },
                {
                  name: STORY_STATE.IN_REVIEW,
                  matches: (story: ReadinessStory) => story.state === STORY_STATE.IN_REVIEW,
                  actions: () => [],
                },
                {
                  name: STORY_STATE.BLOCKED,
                  matches: (story: ReadinessStory) => story.state === STORY_STATE.BLOCKED,
                  actions: (identifier: string): StoryAction[] => [
                    {
                      label: 'Unblock',
                      icon: RotateCcw,
                      onClick: () => void onMove(identifier, STORY_STATE.READY),
                    },
                  ],
                },
              ].map((column) => {
                const stories = readiness.stories.filter(column.matches).sort(sortStories);

                return (
                  <section
                    key={column.name}
                    className="min-w-0 break-words wrap-anywhere rounded-card border border-border bg-surface p-3"
                  >
                    <h4 className="mb-3 break-words wrap-anywhere text-sm font-semibold text-foreground">
                      {column.name} <span className="text-muted">({stories.length})</span>
                    </h4>
                    {stories.length === 0 ? (
                      <p className="py-2 text-sm text-muted">Empty</p>
                    ) : (
                      <ul className="space-y-1">
                        {stories.map((story) => (
                          <li key={story.identifier} className="min-w-0 break-words wrap-anywhere">
                            <BoardCard
                              story={story}
                              actions={column.actions(story.identifier)}
                              moving={movingId !== null}
                            />
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}

function SummaryCard({
  label,
  value,
  icon: Icon,
  tone = 'neutral',
}: {
  label: string;
  value: number;
  icon: typeof Layers3;
  tone?: 'neutral' | 'success' | 'warning';
}) {
  const tones = {
    neutral: 'bg-primary/10 text-primary',
    success: 'bg-success/10 text-success-dark',
    warning: 'bg-warning/10 text-warning',
  };

  return (
    <Card className="flex min-w-0 items-center gap-3 p-3">
      <span className={`shrink-0 rounded-lg p-2 ${tones[tone]}`}>
        <Icon aria-hidden className="h-4 w-4" />
      </span>
      <div className="min-w-0 flex-1 break-words wrap-anywhere">
        <p className="break-words wrap-anywhere text-xl font-bold leading-none text-foreground">
          {value}
        </p>
        <p className="mt-1 break-words wrap-anywhere text-[11px] text-muted">{label}</p>
      </div>
    </Card>
  );
}

export function BurndownCard({
  burndown,
  loading,
  error,
  todayIso,
  pendingStart,
  activePreset,
  onStartChange,
  onSelect,
  onRetry,
}: {
  burndown: Burndown | null;
  loading: boolean;
  error: string | null;
  todayIso: string;
  pendingStart: string;
  activePreset: BurndownPreset;
  onStartChange: (start: string) => void;
  onSelect: (start: string | null, preset: BurndownPreset) => void;
  onRetry: () => void;
}) {
  const windowLabels = {
    default: 'Default window',
    '7d': '7-day window',
    custom: 'Custom window',
  };
  const { minStart } = burndownBounds(todayIso);
  const validation = validateBurndownStart(pendingStart, todayIso);
  const startError = pendingStart ? validation.error : null;
  const points = burndown?.points ?? [];
  const baseline = Math.max(
    1,
    burndown?.total ?? 0,
    burndown?.remaining ?? 0,
    ...points.map(({ remaining, ideal, created, finished }) =>
      Math.max(remaining, ideal, created, finished)
    )
  );
  const yTicks = buildBurndownYTicks(baseline);
  const xTicks = buildBurndownXTicks(points.map(({ date }) => date));
  const xAnchors = { start: 'translate-x-0', middle: '-translate-x-1/2', end: '-translate-x-full' };
  const series = (key: 'remaining' | 'ideal' | 'created' | 'finished') =>
    points
      .map((point, i) => {
        const x = points.length > 1 ? (i / (points.length - 1)) * 100 : 50;
        const y = 100 - (point[key] / baseline) * 100;
        return `${x},${y}`;
      })
      .join(' ');
  const basis = burndown?.rate_basis === 'full_window' ? 'full window' : 'last 7 days';

  return (
    <Card className="mt-6 p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="break-words text-sm font-semibold text-foreground">Burn-down</h3>
            <Badge>{windowLabels[activePreset]}</Badge>
          </div>
          <p className="mt-1 break-words text-[11px] text-muted">Sprint progress over time</p>
        </div>
        <p className="break-words text-xs text-muted">
          <span className="font-semibold text-foreground">{burndown?.remaining ?? '—'}</span> of{' '}
          {burndown?.total ?? '—'} stories remaining
        </p>
      </div>

      <div
        role="group"
        aria-labelledby="burndown-window-label"
        className="mt-3 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-end"
      >
        <div className="min-w-0">
          <label
            htmlFor="burndown-start"
            id="burndown-window-label"
            className="mb-1 block text-sm font-medium text-foreground"
          >
            Start date
          </label>
          <input
            id="burndown-start"
            type="date"
            min={minStart}
            max={todayIso}
            value={pendingStart}
            onChange={(event) => onStartChange(event.target.value)}
            aria-invalid={startError ? true : undefined}
            aria-describedby={startError ? 'burndown-start-error' : undefined}
            className="min-h-11 w-full min-w-0 rounded-lg border border-border bg-surface px-3 text-sm text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:w-auto"
          />
        </div>
        <Button
          variant="primary"
          disabled={!validation.valid}
          onClick={() => {
            if (validation.valid && validation.start) onSelect(validation.start, 'custom');
          }}
        >
          Apply
        </Button>
        <Button
          aria-pressed={activePreset === '7d'}
          onClick={() => onSelect(sevenDayWindow(todayIso).start, '7d')}
        >
          7 days
        </Button>
        <Button onClick={() => onSelect(null, 'default')}>Reset</Button>
      </div>
      {startError && (
        <p id="burndown-start-error" role="alert" className="mt-2 break-words text-sm text-danger">
          {startError}
        </p>
      )}

      {loading ? (
        <div className="mt-3">
          <Skeleton rows={3} />
        </div>
      ) : error ? (
        <div className="mt-3">
          <ErrorNote onRetry={onRetry}>{error}</ErrorNote>
        </div>
      ) : !burndown || burndown.empty || points.length === 0 ? (
        <div className="mt-3">
          <EmptyNote>
            No sprint/date data yet — complete stories via the Product Owner to start a burn-down.
          </EmptyNote>
        </div>
      ) : (
        <>
          {burndown.projected_days_to_finish != null && burndown.projected_finish_date ? (
            <p className="mt-3 w-full break-words text-xs text-muted">
              {`~${burndown.projected_days_to_finish} days to clear backlog, est. ${burndown.projected_finish_date}, based on ${basis}`}
            </p>
          ) : (
            <div className="mt-3 w-full">
              <EmptyNote>
                No ETA yet — not enough completed stories to project a finish date.
              </EmptyNote>
            </div>
          )}

          <div className="mt-3 flex flex-wrap gap-3 break-words text-[11px] text-muted">
            {[
              ['Actual', 'bg-primary'],
              ['Ideal', 'bg-muted'],
              ['Created', 'bg-success'],
              ['Finished', 'bg-warning'],
            ].map(([label, color]) => (
              <span key={label} className="inline-flex items-center gap-1">
                <span aria-hidden className={`h-2 w-2 rounded-full ${color}`} />
                {label}
              </span>
            ))}
          </div>

          <div className="mt-3 flex w-full min-w-0 max-w-full gap-2">
            <div className="flex h-56 min-h-56 w-8 shrink-0 flex-col justify-between text-right text-[10px] text-muted sm:text-xs">
              {yTicks.map(({ label, positionPct }) => (
                <span key={positionPct} data-testid="burndown-y-tick">
                  {label}
                </span>
              ))}
            </div>
            <div className="min-w-0 flex-1">
              <div className="relative h-56 min-h-56 w-full max-w-full">
                {yTicks.map(({ positionPct }) => (
                  <div
                    key={positionPct}
                    data-testid="burndown-gridline"
                    aria-hidden
                    className="absolute left-0 right-0 border-t border-border"
                    style={{ top: `${positionPct}%` }}
                  />
                ))}
                <svg
                  className="relative z-10 h-full w-full max-w-full text-primary"
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                  role="img"
                  aria-label="Sprint burn-down chart"
                >
                  <polyline
                    points={series('remaining')}
                    fill="none"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    vectorEffect="non-scaling-stroke"
                  />
                  <polyline
                    points={series('ideal')}
                    fill="none"
                    stroke="currentColor"
                    strokeDasharray="5 5"
                    strokeLinecap="round"
                    strokeWidth="1.5"
                    opacity="0.45"
                    vectorEffect="non-scaling-stroke"
                  />
                  <polyline
                    points={series('created')}
                    fill="none"
                    className="stroke-success"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="1.5"
                    vectorEffect="non-scaling-stroke"
                  />
                  <polyline
                    points={series('finished')}
                    fill="none"
                    className="stroke-warning"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="1.5"
                    vectorEffect="non-scaling-stroke"
                  />
                </svg>
              </div>
              <div className="relative mt-1 h-4 w-full">
                {xTicks.map(({ label, positionPct, anchor }) => (
                  <span
                    key={positionPct}
                    data-testid="burndown-x-tick"
                    className={`absolute w-max max-w-full text-[10px] text-muted sm:text-xs ${xAnchors[anchor]}`}
                    style={{ left: `${positionPct}%` }}
                  >
                    {label}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </>
      )}
    </Card>
  );
}

type StoryAction = {
  label: string;
  icon: typeof ArrowRight;
  onClick: () => void;
};

function BoardCard({
  story,
  actions,
  moving,
}: {
  story: ReadinessStory;
  actions: StoryAction[];
  moving: boolean;
}) {
  return (
    <article className="min-w-0 break-words wrap-anywhere rounded border border-border bg-surface-muted p-3">
      <p className="break-words wrap-anywhere text-[11px] font-semibold text-muted">
        {story.identifier}
      </p>
      <h5 className="mt-0.5 break-words wrap-anywhere text-sm font-medium leading-snug text-foreground">
        {story.title}
      </h5>

      <div className="mt-2 flex flex-wrap items-center gap-1">
        <Badge tone={PRIORITY_TONE[story.priority ?? 0] ?? 'neutral'}>
          {priorityLabel(story.priority)}
        </Badge>
        {story.ready ? (
          <Badge tone="success">Ready</Badge>
        ) : (
          <Badge tone="warning">Needs work</Badge>
        )}
      </div>

      {story.checklist?.length ? (
        <ul role="list" className="mt-2 space-y-1 list-none">
          {story.checklist.map((item) => {
            const Icon = item.passed ? CheckCircle2 : AlertTriangle;
            return (
              <li key={item.key} className="flex items-start gap-1.5 text-xs">
                <Icon
                  aria-hidden
                  className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                    item.passed ? 'text-success' : 'text-warning'
                  }`}
                />
                <span className="sr-only">{item.passed ? 'Passed' : 'Failed'}:</span>
                <div className="min-w-0 break-words">
                  <p className="break-words wrap-anywhere text-foreground">{item.label}</p>
                  {!item.passed && item.reason && (
                    <p className="break-words wrap-anywhere text-muted">{item.reason}</p>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      ) : null}

      {actions.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1">
          {actions.map(({ label, icon: Icon, onClick }) => (
            <button
              key={label}
              type="button"
              aria-label={label}
              title={label}
              onClick={onClick}
              disabled={moving}
              className="inline-flex min-h-11 min-w-11 items-center justify-center rounded border border-border text-muted hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Icon aria-hidden className="h-4 w-4" />
            </button>
          ))}
        </div>
      )}
    </article>
  );
}

function sortStories(a: ReadinessStory, b: ReadinessStory) {
  const priorityA = a.priority && a.priority > 0 ? a.priority : 999;
  const priorityB = b.priority && b.priority > 0 ? b.priority : 999;
  return priorityA - priorityB || a.identifier.localeCompare(b.identifier);
}

export default ReadinessPage;
