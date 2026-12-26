import { useEffect, useMemo, useState } from 'react';
import { Badge, Button, Card, EmptyNote, ErrorNote, Skeleton, Tabs } from './ui';
import {
  filterAgentTrendsForProfile,
  getAgentImprovementTrends,
  type AgentImprovementBucket,
  type AgentImprovementTrendItem,
  type AgentImprovementTrends,
  type ImprovementTrendRange,
} from '../lib/agentImprovementTrends';
import { usePageProfile } from '../lib/profileScope';

const RANGE_OPTIONS: { value: ImprovementTrendRange; label: string }[] = [
  { value: 'days', label: 'Days (14)' },
  { value: 'weeks', label: 'Weeks (12)' },
  { value: 'months', label: 'Months (12)' },
];

function percent(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return 'No data';
  return `${Math.round(value * 100)}%`;
}

function formatDate(value: string | null): string {
  if (!value) return 'Unknown';
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? value : parsed.toLocaleDateString();
}

function TrendChart({ item }: { item: AgentImprovementTrendItem }) {
  const points = item.buckets;
  if (points.length === 0) {
    return <span className="text-xs text-muted">No trend buckets available.</span>;
  }
  const width = 320;
  const height = 120;
  const padding = { left: 28, right: 8, top: 8, bottom: 22 };
  const plotWidth = width - padding.left - padding.right;
  const plotHeight = height - padding.top - padding.bottom;
  const step = points.length > 1 ? plotWidth / (points.length - 1) : 0;
  const x = (index: number) => padding.left + index * step;
  const y = (value: number) => padding.top + (1 - Math.max(0, Math.min(1, value))) * plotHeight;
  const lineFor = (key: 'success_rate' | 'outcome_quality_score') =>
    points
      .map((point, index) =>
        point[key] === null || point[key] === undefined
          ? null
          : `${x(index).toFixed(1)},${y(point[key] as number).toFixed(1)}`
      )
      .filter((entry): entry is string => entry !== null)
      .join(' ');
  const successLine = lineFor('success_rate');
  const qualityLine = lineFor('outcome_quality_score');
  const labelIndexes = [0, Math.floor((points.length - 1) / 2), points.length - 1].filter(
    (value, index, all) => all.indexOf(value) === index
  );
  const latest = points[points.length - 1];
  return (
    <div className="min-w-0">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-32 w-full"
        role="img"
        aria-label={`Success rate and quality score trend for ${item.agent_id}`}
      >
        {[0, 0.5, 1].map((tick) => (
          <g key={tick}>
            <line
              x1={padding.left}
              x2={width - padding.right}
              y1={y(tick)}
              y2={y(tick)}
              stroke="var(--color-border)"
              strokeWidth="1"
            />
            <text x={0} y={y(tick) + 3} fontSize="9" fill="var(--color-muted)">
              {Math.round(tick * 100)}%
            </text>
          </g>
        ))}
        {qualityLine && (
          <polyline
            points={qualityLine}
            fill="none"
            stroke="var(--color-success)"
            strokeWidth="1.75"
            strokeDasharray="4 3"
          />
        )}
        {successLine && (
          <polyline
            points={successLine}
            fill="none"
            stroke="var(--color-primary)"
            strokeWidth="2"
          />
        )}
        {points.map((point, index) => (
          <g key={point.label}>
            {point.success_rate !== null && (
              <circle cx={x(index)} cy={y(point.success_rate)} r="2.5" fill="var(--color-primary)">
                <title>
                  {point.label}: success {percent(point.success_rate)}, quality{' '}
                  {percent(point.outcome_quality_score)}
                </title>
              </circle>
            )}
          </g>
        ))}
        {labelIndexes.map((index) => (
          <text
            key={points[index].label}
            x={x(index)}
            y={height - 6}
            fontSize="9"
            textAnchor={index === 0 ? 'start' : index === points.length - 1 ? 'end' : 'middle'}
            fill="var(--color-muted)"
          >
            {points[index].label}
          </text>
        ))}
      </svg>
      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
        <span>
          <span aria-hidden className="mr-1 inline-block h-2 w-2 rounded-full bg-primary" />
          Success rate
        </span>
        <span>
          <span aria-hidden className="mr-1 inline-block h-2 w-2 rounded-full bg-success" />
          Quality score
        </span>
        <span>
          Latest ({latest.label}): {percent(latest.success_rate)} success ·{' '}
          {percent(latest.outcome_quality_score)} quality
        </span>
      </div>
    </div>
  );
}

function ActivityBars({ buckets }: { buckets: AgentImprovementBucket[] }) {
  const max = Math.max(
    1,
    ...buckets.map((bucket) => Math.max(bucket.suggestions_made, bucket.lessons_learned))
  );
  return (
    <div
      className="flex min-w-0 items-end gap-1 overflow-x-auto"
      role="img"
      aria-label="Suggestions made and lessons learned per period"
    >
      {buckets.map((bucket) => (
        <div key={bucket.label} className="flex min-w-0 shrink-0 flex-col items-center gap-1">
          <div className="flex h-16 items-end gap-0.5">
            <span
              title={`${bucket.label}: ${bucket.suggestions_made} suggestions`}
              className="inline-block w-2 rounded-t bg-primary/70"
              style={{ height: `${Math.max(4, (bucket.suggestions_made / max) * 64)}px` }}
            />
            <span
              title={`${bucket.label}: ${bucket.lessons_learned} lessons`}
              className="inline-block w-2 rounded-t bg-success/70"
              style={{ height: `${Math.max(4, (bucket.lessons_learned / max) * 64)}px` }}
            />
          </div>
          <span className="text-xs text-muted sm:whitespace-nowrap">
            {bucket.label.slice(5) || bucket.label}
          </span>
        </div>
      ))}
    </div>
  );
}

function AgentTrendCard({ item }: { item: AgentImprovementTrendItem }) {
  const activeLessons = item.lessons.filter((lesson) => lesson.status !== 'retired');
  const retiredLessons = item.lessons.length - activeLessons.length;
  const objectivePercent =
    item.objectives_total > 0 ? item.objectives_met / item.objectives_total : 0;
  return (
    <Card className="min-w-0">
      <div className="flex min-w-0 flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <a
            href={`/agents/${encodeURIComponent(item.agent_id)}`}
            className="inline-flex min-h-11 items-center break-words wrap-anywhere text-base font-semibold text-primary"
          >
            {item.agent_id}
          </a>
          <p className="break-words text-xs text-muted">
            {item.role_metric.label}: {item.role_metric.value}
            {item.role_metric.unit ? ` ${item.role_metric.unit}` : ''}
          </p>
        </div>
        <div className="flex min-w-0 flex-wrap gap-1">
          <Badge tone="info" wrap>
            Success {percent(item.success_rate)}
          </Badge>
          <Badge tone="success" wrap>
            Quality {percent(item.outcome_quality_score)}
          </Badge>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-1 gap-3 lg:grid-cols-2">
        <div className="min-w-0 rounded-lg border border-border bg-surface-muted/20 p-2">
          <h3 className="text-sm font-semibold">Performance trend</h3>
          <TrendChart item={item} />
        </div>
        <div className="min-w-0 rounded-lg border border-border bg-surface-muted/20 p-2">
          <h3 className="text-sm font-semibold">Activity over time</h3>
          <ActivityBars buckets={item.buckets} />
          <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted">
            <span>
              <span aria-hidden className="mr-1 inline-block h-2 w-2 rounded-full bg-primary/70" />
              Suggestions made
            </span>
            <span>
              <span aria-hidden className="mr-1 inline-block h-2 w-2 rounded-full bg-success/70" />
              Lessons learned
            </span>
          </div>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-3">
        <div className="min-w-0">
          <h3 className="text-sm font-semibold">Lessons learned</h3>
          <p className="text-xs text-muted">
            {activeLessons.length} active · {retiredLessons} retired · {item.lessons_applied}{' '}
            applied
          </p>
          {activeLessons.length === 0 ? (
            <p className="mt-1 text-xs text-muted">No lessons recorded yet.</p>
          ) : (
            <ul className="mt-1 flex max-h-40 flex-col gap-1 overflow-y-auto text-xs">
              {activeLessons.slice(0, 6).map((lesson) => (
                <li key={lesson.id || lesson.text} className="break-words">
                  {lesson.text}
                  {lesson.created_at && (
                    <span className="text-muted"> — {formatDate(lesson.created_at)}</span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="min-w-0">
          <h3 className="text-sm font-semibold">Objectives progress</h3>
          <p className="text-xs text-muted">
            {item.objectives_met} / {item.objectives_total} objectives met
          </p>
          <div
            className="mt-1 h-2 w-full overflow-hidden rounded-full bg-surface-muted"
            role="progressbar"
            aria-label={`Objectives progress for ${item.agent_id}`}
            aria-valuemin={0}
            aria-valuemax={item.objectives_total}
            aria-valuenow={item.objectives_met}
          >
            <span
              className="block h-full rounded-full bg-primary"
              style={{ width: `${Math.round(objectivePercent * 100)}%` }}
            />
          </div>
          {item.objectives.length === 0 ? (
            <p className="mt-1 text-xs text-muted">No objectives configured.</p>
          ) : (
            <ul className="mt-1 flex max-h-40 flex-col gap-1 overflow-y-auto text-xs">
              {item.objectives.slice(0, 6).map((objective) => (
                <li key={objective.text} className="flex gap-1 break-words">
                  <span aria-hidden>{objective.met ? '✓' : '○'}</span>
                  <span>{objective.text}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="min-w-0">
          <h3 className="text-sm font-semibold">Suggestions made</h3>
          <p className="text-xs text-muted">{item.suggestion_count} recorded outcomes</p>
          {item.suggestions.length === 0 ? (
            <p className="mt-1 text-xs text-muted">No suggestions recorded yet.</p>
          ) : (
            <ul className="mt-1 flex max-h-40 flex-col gap-1 overflow-y-auto text-xs">
              {item.suggestions.slice(0, 6).map((suggestion, index) => (
                <li
                  key={suggestion.id || `${suggestion.source}:${suggestion.timestamp}:${index}`}
                  className="break-words"
                >
                  <Badge tone={suggestion.signal === 'rejected' ? 'warning' : 'success'} wrap>
                    {suggestion.signal || 'recorded'}
                  </Badge>{' '}
                  {suggestion.evidence || suggestion.source}
                  {suggestion.timestamp && (
                    <span className="text-muted"> — {formatDate(suggestion.timestamp)}</span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </Card>
  );
}

export default function AgentImprovementTrendsPanel({
  loadTrends = getAgentImprovementTrends,
}: {
  loadTrends?: typeof getAgentImprovementTrends;
} = {}) {
  const scope = usePageProfile();
  const [range, setRange] = useState<ImprovementTrendRange>('weeks');
  const [data, setData] = useState<AgentImprovementTrends | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    const profile = scope.loading ? undefined : scope.profile || undefined;
    loadTrends({ range, profile })
      .then((result) => {
        if (active) setData(result);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load agent improvement trends.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [loadTrends, range, scope.profile, scope.loading, reloadToken]);

  const items = useMemo(
    () => (data ? filterAgentTrendsForProfile(data.items, scope) : []),
    [data, scope]
  );

  if (loading) {
    return <Skeleton rows={6} label="Loading agent improvement trends" />;
  }
  if (error) {
    return <ErrorNote onRetry={() => setReloadToken((value) => value + 1)}>{error}</ErrorNote>;
  }
  if (!data) {
    return <EmptyNote>No agent improvement trends available yet.</EmptyNote>;
  }

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Card className="min-w-0">
        <div className="flex min-w-0 flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-base font-semibold">Agent self-improvement over time</h2>
            <p className="break-words text-xs text-muted">
              Lessons learned, performance metrics trend, objectives progress and suggestions made
              for each agent. Showing agents enabled for the{' '}
              <span className="font-medium text-foreground">{scope.label}</span> profile.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="primary" wrap>
              {scope.label}
            </Badge>
            <Badge wrap>
              {items.length} of {data.agent_count} agents
            </Badge>
            <Button variant="outline" size="sm" onClick={() => setReloadToken((v) => v + 1)}>
              Refresh
            </Button>
          </div>
        </div>
        <div className="mt-3">
          <Tabs<ImprovementTrendRange>
            aria-label="Trend time range"
            value={range}
            onValueChange={setRange}
            scrollable
            options={RANGE_OPTIONS}
          />
        </div>
        {data.errors.length > 0 && (
          <p className="mt-2 break-words text-xs text-warning">
            Partial data: {data.errors.join(', ')}.
          </p>
        )}
      </Card>

      {items.length === 0 ? (
        <EmptyNote>
          No agents are enabled for the {scope.label} profile, or no outcomes have been recorded
          yet.
        </EmptyNote>
      ) : (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          {items.map((item) => (
            <AgentTrendCard key={item.agent_id} item={item} />
          ))}
        </div>
      )}
    </div>
  );
}
