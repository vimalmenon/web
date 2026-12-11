import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Layers3, ListChecks, RefreshCw, Unlink } from 'lucide-react';
import { getReadiness } from '../lib/helios';
import type { Readiness, ReadinessStory } from '../lib/helios';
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

const MISSING_SECTION_LABELS: Record<string, string> = {
  context: 'Context',
  acceptance_criteria: 'Acceptance Criteria',
  test_plan: 'Test Plan',
  definition_of_done: 'Definition of Done',
  dependencies: 'Dependencies',
};

export default function ReadinessPage() {
  const [readiness, setReadiness] = useState<Readiness | null>(null);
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

  useEffect(() => {
    void refreshReadiness();
  }, [refreshReadiness]);

  return (
    <div className="mx-auto max-w-6xl">
      <PONav />
      <PageHeader
        title="Readiness"
        description="Backlog health — which stories are ready to be picked up, and what's blocking the rest."
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={() => void refreshReadiness()}
            disabled={loading}
          >
            <RefreshCw aria-hidden className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            {loading ? 'Refreshing…' : 'Refresh'}
          </Button>
        }
      />

      {error && <ErrorNote>Could not reach the product-owner backend.</ErrorNote>}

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

function ReadinessStoryCard({ story }: { story: ReadinessStory }) {
  return (
    <article className="rounded border border-border bg-surface p-3">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-semibold text-muted">{story.identifier}</p>
          <h4 className="mt-0.5 break-words text-sm font-medium leading-snug text-foreground">
            {story.title}
          </h4>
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
