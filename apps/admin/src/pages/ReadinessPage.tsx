import { useCallback, useEffect, useState } from 'react';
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
import { PRIORITY_TONE, priorityLabel } from '../lib/po';

export default function ReadinessPage() {
  const navigate = useNavigate();
  const [readiness, setReadiness] = useState<Readiness | null>(null);
  const [burndown, setBurndown] = useState<Burndown | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [movingId, setMovingId] = useState<string | null>(null);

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

  const refreshBurndown = useCallback(async () => {
    try {
      setBurndown(await getBurndown());
    } catch {
      setError('Could not reach the product-owner backend.');
    }
  }, []);

  const onMove = useCallback(
    async (identifier: string, state: string) => {
      setMovingId(identifier);
      try {
        await transitionStory(identifier, state);
        await Promise.all([refreshReadiness(), refreshBurndown()]);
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
    void refreshBurndown();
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
                void refreshBurndown();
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
            void refreshBurndown();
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

          <BurndownCard burndown={burndown} />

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
                  name: 'Backlog',
                  matches: (story: ReadinessStory) =>
                    ['Backlog', 'Todo', 'Pending'].includes(story.state ?? ''),
                  actions: (identifier: string): StoryAction[] => [
                    {
                      label: 'Mark ready',
                      icon: ArrowRight,
                      onClick: () => void onMove(identifier, 'Ready'),
                    },
                  ],
                },
                {
                  name: 'Ready',
                  matches: (story: ReadinessStory) => story.state === 'Ready',
                  actions: (identifier: string): StoryAction[] => [
                    {
                      label: 'Start working',
                      icon: Play,
                      onClick: () => void onMove(identifier, 'In Progress'),
                    },
                    {
                      label: 'Block',
                      icon: Ban,
                      onClick: () => void onMove(identifier, 'Blocked'),
                    },
                  ],
                },
                {
                  name: 'In Progress',
                  matches: (story: ReadinessStory) => story.state === 'In Progress',
                  actions: (identifier: string): StoryAction[] => [
                    {
                      label: 'Block',
                      icon: Ban,
                      onClick: () => void onMove(identifier, 'Blocked'),
                    },
                    {
                      label: 'Submit for review',
                      icon: ArrowRight,
                      onClick: () => void onMove(identifier, 'In Review'),
                    },
                  ],
                },
                {
                  name: 'In Review',
                  matches: (story: ReadinessStory) => story.state === 'In Review',
                  actions: () => [],
                },
                {
                  name: 'Blocked',
                  matches: (story: ReadinessStory) => story.state === 'Blocked',
                  actions: (identifier: string): StoryAction[] => [
                    {
                      label: 'Unblock',
                      icon: RotateCcw,
                      onClick: () => void onMove(identifier, 'Ready'),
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

function BurndownCard({ burndown }: { burndown: Burndown | null }) {
  if (!burndown) {
    return (
      <Card className="mt-6">
        <Skeleton rows={3} />
      </Card>
    );
  }

  if (burndown.empty) {
    return (
      <Card className="mt-6 p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <div>
            <h3 className="break-words text-sm font-semibold text-foreground">Burn-down</h3>
            <p className="mt-1 break-words text-[11px] text-muted">Sprint progress over time</p>
          </div>
          <p className="break-words text-xs text-muted">
            <span className="font-semibold text-foreground">{burndown.remaining}</span> of{' '}
            {burndown.total} stories remaining
          </p>
        </div>
        <div className="mt-3">
          <EmptyNote>
            No sprint/date data yet — complete stories via the Product Owner to start a burn-down.
          </EmptyNote>
        </div>
      </Card>
    );
  }

  const width = 600;
  const height = 220;
  const left = 24;
  const right = 24;
  const top = 16;
  const bottom = 32;
  const plotWidth = width - left - right;
  const plotHeight = height - top - bottom;
  const maxValue = Math.max(
    1,
    burndown.total,
    burndown.remaining,
    ...burndown.points.map((point) => point.ideal),
    ...burndown.points.map((point) => point.created),
    ...burndown.points.map((point) => point.finished)
  );
  const x = (index: number) =>
    left + (burndown.points.length > 1 ? (index / (burndown.points.length - 1)) * plotWidth : 0);
  const y = (value: number) => top + (1 - value / maxValue) * plotHeight;
  const actualPoints = burndown.points
    .map((point, index) => `${x(index)},${y(point.remaining)}`)
    .join(' ');
  const idealPoints = burndown.points
    .map((point, index) => `${x(index)},${y(point.ideal)}`)
    .join(' ');
  const createdPoints = burndown.points
    .map((point, index) => `${x(index)},${y(point.created)}`)
    .join(' ');
  const finishedPoints = burndown.points
    .map((point, index) => `${x(index)},${y(point.finished)}`)
    .join(' ');
  const basis = burndown.rate_basis === 'full_window' ? 'full window' : 'last 7 days';

  return (
    <Card className="mt-6 p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <div>
          <h3 className="break-words text-sm font-semibold text-foreground">Burn-down</h3>
          <p className="mt-1 break-words text-[11px] text-muted">Sprint progress over time</p>
        </div>
        <p className="break-words text-xs text-muted">
          <span className="font-semibold text-foreground">{burndown.remaining}</span> of{' '}
          {burndown.total} stories remaining
        </p>
      </div>

      {burndown.projected_days_to_finish != null && burndown.projected_finish_date ? (
        <p className="mt-3 w-full break-words text-xs text-muted">
          {`~${burndown.projected_days_to_finish} days to clear backlog, est. ${burndown.projected_finish_date}, based on ${basis}`}
        </p>
      ) : (
        <div className="mt-3 w-full">
          <EmptyNote>No ETA yet — not enough completed stories to project a finish date.</EmptyNote>
        </div>
      )}

      <div className="mt-3 flex flex-wrap gap-3 break-words text-[11px] text-muted">
        <span className="inline-flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-primary" />
          Actual
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-muted" />
          Ideal
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-success" />
          Created
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-warning" />
          Finished
        </span>
      </div>

      <svg
        viewBox="0 0 600 220"
        className="mt-2 w-full text-primary"
        preserveAspectRatio="none"
        role="img"
        aria-label="Sprint burn-down chart"
      >
        <polyline
          points={actualPoints}
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="2"
          vectorEffect="non-scaling-stroke"
        />
        <polyline
          points={idealPoints}
          fill="none"
          stroke="currentColor"
          strokeDasharray="5 5"
          strokeLinecap="round"
          strokeWidth="1.5"
          opacity="0.45"
          vectorEffect="non-scaling-stroke"
        />
        <polyline
          points={createdPoints}
          fill="none"
          className="stroke-success"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.5"
          vectorEffect="non-scaling-stroke"
        />
        <polyline
          points={finishedPoints}
          fill="none"
          className="stroke-warning"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.5"
          vectorEffect="non-scaling-stroke"
        />
        <text x={left} y={height - 8} fill="currentColor" fontSize="11" opacity="0.65">
          {burndown.points[0]?.date}
        </text>
        <text
          x={width - right}
          y={height - 8}
          fill="currentColor"
          fontSize="11"
          opacity="0.65"
          textAnchor="end"
        >
          {burndown.points[burndown.points.length - 1]?.date}
        </text>
      </svg>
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
