import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Layers3,
  ListChecks,
  Plus,
  RefreshCw,
  Unlink,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { getBurndown, getReadiness } from '../lib/helios';
import type { Burndown, Readiness, ReadinessStory } from '../lib/helios';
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
import { PRIORITY_TONE, priorityLabel } from '../lib/po';
import { useStoryFeatures } from '../lib/storyFeatures';

const MISSING_SECTION_LABELS: Record<string, string> = {
  context: 'Context',
  acceptance_criteria: 'Acceptance Criteria',
  test_plan: 'Test Plan',
  definition_of_done: 'Definition of Done',
  dependencies: 'Dependencies',
};

export default function ReadinessPage() {
  const navigate = useNavigate();
  const [readiness, setReadiness] = useState<Readiness | null>(null);
  const [burndown, setBurndown] = useState<Burndown | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);

  const refreshReadiness = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      setReadiness(await getReadiness());
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshBurndown = useCallback(async () => {
    try {
      setBurndown(await getBurndown());
    } catch {
      setError(true);
    }
  }, []);

  useEffect(() => {
    void refreshReadiness();
    void refreshBurndown();
  }, [refreshBurndown, refreshReadiness]);

  return (
    <div className="mx-auto w-full">
      <PONav />
      <PageHeader
        title="Readiness"
        description="Backlog health — which stories are ready to be picked up, and what's blocking the rest."
        actions={
          <div className="flex flex-col gap-2 sm:flex-row">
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
          Could not reach the product-owner backend.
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

          <div className="mt-5 flex items-center justify-between">
            <h3 className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
              <ListChecks aria-hidden className="h-4 w-4 text-muted" />
              Stories
            </h3>
            <span className="text-xs text-muted">{readiness.stories.length}</span>
          </div>

          {readiness.stories.length === 0 ? (
            <div className="mt-3">
              <EmptyNote>
                No active stories in the backlog. When the Product Owner adds stories, their
                readiness will show here.
              </EmptyNote>
            </div>
          ) : (
            <div className="mt-3 space-y-2">
              {readiness.stories.map((story) => (
                <ReadinessStoryCard key={story.identifier} story={story} />
              ))}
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
    success: 'bg-success/10 text-success',
    warning: 'bg-warning/10 text-warning',
  };

  return (
    <Card className="flex items-center gap-3 p-3">
      <span className={`rounded-lg p-2 ${tones[tone]}`}>
        <Icon aria-hidden className="h-4 w-4" />
      </span>
      <div>
        <p className="text-xl font-bold leading-none text-foreground">{value}</p>
        <p className="mt-1 text-[11px] text-muted">{label}</p>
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
            <h3 className="text-sm font-semibold text-foreground">Burn-down</h3>
            <p className="mt-1 text-[11px] text-muted">Sprint progress over time</p>
          </div>
          <p className="text-xs text-muted">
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
    ...burndown.points.map((point) => point.ideal)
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

  return (
    <Card className="mt-6 p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <div>
          <h3 className="text-sm font-semibold text-foreground">Burn-down</h3>
          <p className="mt-1 text-[11px] text-muted">Sprint progress over time</p>
        </div>
        <p className="text-xs text-muted">
          <span className="font-semibold text-foreground">{burndown.remaining}</span> of{' '}
          {burndown.total} stories remaining
        </p>
      </div>

      <div className="mt-3 flex flex-wrap gap-3 text-[11px] text-muted">
        <span className="inline-flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-primary" />
          Actual
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-muted" />
          Ideal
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

function ReadinessStoryCard({ story }: { story: ReadinessStory }) {
  const { featureFor } = useStoryFeatures();

  return (
    <article className="rounded border border-border bg-surface p-3">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-semibold text-muted">{story.identifier}</p>
          <h4 className="mt-0.5 break-words text-sm font-medium leading-snug text-foreground">
            {story.title}
          </h4>
          <div className="mt-1 flex flex-wrap items-center gap-1">
            <Badge tone={featureFor(story.identifier) ? 'primary' : 'neutral'} className="text-sm">
              {featureFor(story.identifier) ?? 'Uncategorised'}
            </Badge>
          </div>
          {story.parent ? (
            <p className="mt-1 text-[11px] text-muted">Parent: {story.parent}</p>
          ) : (
            <p className="mt-1 flex items-center gap-1 text-[11px] text-warning">
              {!story.epic_linked && <Unlink aria-hidden className="h-3 w-3" />}
              No epic
            </p>
          )}
        </div>

        <div className="flex flex-wrap gap-1 sm:shrink-0">
          <Badge>{story.state ?? 'Unknown'}</Badge>
          <Badge tone={PRIORITY_TONE[story.priority ?? 0] ?? 'neutral'}>
            {priorityLabel(story.priority)}
          </Badge>
        </div>
      </div>

      <div className="mt-2 flex flex-wrap gap-1">
        {story.ready ? (
          <Badge tone="success">Ready</Badge>
        ) : (
          <Badge tone="warning">Needs work</Badge>
        )}
      </div>

      {!story.ready && (
        <div className="mt-2">
          <p className="text-xs text-muted">Missing template sections:</p>
          <div className="mt-1 flex flex-wrap gap-1">
            {story.missing_sections.map((section) => (
              <span
                key={section}
                className="rounded bg-surface-muted px-1.5 py-0.5 text-[10px] text-muted"
              >
                {MISSING_SECTION_LABELS[section] ?? section}
              </span>
            ))}
            {!story.epic_linked && (
              <span className="rounded bg-surface-muted px-1.5 py-0.5 text-[10px] text-muted">
                Epic linkage
              </span>
            )}
          </div>
        </div>
      )}

      {story.url && (
        <a
          href={story.url}
          target="_blank"
          rel="noreferrer"
          className="mt-2 inline-flex min-h-11 items-center text-xs text-primary hover:underline sm:min-h-0"
        >
          Open in Linear
        </a>
      )}
    </article>
  );
}
