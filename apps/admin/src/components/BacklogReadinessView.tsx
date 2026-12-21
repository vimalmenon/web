import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Ban,
  CheckCircle2,
  GitBranch,
  Layers3,
  Play,
  RotateCcw,
} from 'lucide-react';
import { Badge, Button, Card, EmptyNote } from './ui';
import { deriveBacklogReadiness, deriveCoverageGaps } from '../lib/backlogInsights';
import { localIsoDate } from '../lib/burndownWindow';
import { getBurndown, type BacklogItem, type Burndown, type CoverageGapItem } from '../lib/helios';
import { PRIORITY_TONE, STORY_STATE, getStoryStateTone, priorityLabel } from '../lib/po';
import { BurndownCard, type BurndownPreset } from '../pages/ReadinessPage';

export interface BacklogReadinessViewProps {
  items: readonly BacklogItem[];
  onMove?: (identifier: string, state: string) => void | Promise<void>;
  moving?: boolean;
}

const blockAction = { label: 'Block', icon: Ban, state: STORY_STATE.BLOCKED };
const columns = [
  {
    key: 'backlog',
    name: STORY_STATE.BACKLOG,
    actions: [{ label: 'Mark ready', icon: ArrowRight, state: STORY_STATE.READY }],
  },
  {
    key: 'ready',
    name: STORY_STATE.READY,
    actions: [{ label: 'Start working', icon: Play, state: STORY_STATE.IN_PROGRESS }, blockAction],
  },
  {
    key: 'inProgress',
    name: STORY_STATE.IN_PROGRESS,
    actions: [
      blockAction,
      { label: 'Submit for review', icon: ArrowRight, state: STORY_STATE.IN_REVIEW },
    ],
  },
  { key: 'inReview', name: STORY_STATE.IN_REVIEW, actions: [] },
  {
    key: 'blocked',
    name: STORY_STATE.BLOCKED,
    actions: [{ label: 'Unblock', icon: RotateCcw, state: STORY_STATE.READY }],
  },
] as const;

export function BacklogReadinessView({ items, onMove, moving }: BacklogReadinessViewProps) {
  const lens = deriveBacklogReadiness(items);
  const coverage = deriveCoverageGaps(items);
  const [burndown, setBurndown] = useState<Burndown | null>(null);
  const [burndownLoading, setBurndownLoading] = useState(true);
  const [burndownError, setBurndownError] = useState<string | null>(null);
  const [activeStart, setActiveStart] = useState<string | null>(null);
  const [pendingStart, setPendingStart] = useState('');
  const [activePreset, setActivePreset] = useState<BurndownPreset>('default');
  const latestBurndownRequest = useRef<{ start: string | null } | null>(null);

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

  useEffect(() => {
    void refreshBurndown(null);
    return () => {
      latestBurndownRequest.current = null;
    };
  }, [refreshBurndown]);

  return (
    <div className="min-w-0 max-w-full space-y-4" data-testid="backlog-readiness-view">
      <section aria-labelledby="backlog-readiness-heading">
        <h3 id="backlog-readiness-heading" className="mb-2 text-sm font-semibold text-foreground">
          {STORY_STATE.READY} vs blocked
        </h3>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <SummaryCard label="Total" value={lens.summary.total} icon={Layers3} />
          <SummaryCard label={STORY_STATE.READY} value={lens.summary.ready} icon={CheckCircle2} />
          <SummaryCard label={STORY_STATE.BLOCKED} value={lens.summary.blocked} icon={Ban} />
          <SummaryCard label="Needs work" value={lens.summary.needs_work} icon={AlertTriangle} />
        </div>
      </section>

      <BurndownCard
        burndown={burndown}
        loading={burndownLoading}
        error={burndownError}
        todayIso={localIsoDate(new Date())}
        pendingStart={pendingStart}
        activePreset={activePreset}
        onStartChange={setPendingStart}
        onSelect={selectBurndownWindow}
        onRetry={() => void refreshBurndown(activeStart)}
      />

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2 xl:grid-cols-5">
        {columns.map(({ key, name, actions }) => {
          const stories = lens.columns[key];
          return (
            <section
              key={key}
              className="min-w-0 break-words wrap-anywhere rounded-card border border-border bg-surface p-3"
            >
              <h4 className="mb-3 text-sm font-semibold text-foreground">
                {name} <span className="text-muted">({stories.length})</span>
              </h4>
              {stories.length === 0 ? (
                <p className="py-2 text-sm text-muted">Empty</p>
              ) : (
                <ul className="space-y-2">
                  {stories.map((item) => (
                    <li key={item.identifier}>
                      <article className="min-w-0 break-words wrap-anywhere rounded border border-border bg-surface-muted p-3">
                        <p className="text-[11px] font-semibold text-muted">{item.identifier}</p>
                        <h5 className="text-sm font-semibold text-foreground">{item.title}</h5>
                        <div className="mt-2 flex flex-wrap gap-1">
                          <PriorityBadge priority={item.priority} />
                          {item.state === STORY_STATE.READY ? (
                            <Badge tone="success">{STORY_STATE.READY}</Badge>
                          ) : item.state === STORY_STATE.BLOCKED ? (
                            <Badge tone="danger">{STORY_STATE.BLOCKED}</Badge>
                          ) : (
                            <Badge tone="warning">Needs work</Badge>
                          )}
                        </div>
                        {onMove && actions.length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-1">
                            {actions.map(({ label, icon: Icon, state }) => (
                              <Button
                                key={label}
                                variant="outline"
                                size="sm"
                                className="min-h-11 min-w-11 px-2"
                                aria-label={label}
                                title={label}
                                disabled={moving}
                                onClick={() => void onMove(item.identifier, state)}
                              >
                                <Icon aria-hidden className="h-4 w-4" />
                              </Button>
                            ))}
                          </div>
                        )}
                      </article>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          );
        })}
      </div>

      <section
        id="coverage-gaps"
        aria-labelledby="coverage-gaps-heading"
        className="mt-6 min-w-0 max-w-full scroll-mt-20"
      >
        <h3 id="coverage-gaps-heading" className="text-sm font-semibold text-foreground">
          Coverage gaps
        </h3>
        <p className="mt-1 break-words text-sm text-muted">
          Epic-coverage gaps — stories with no epic, epics with no stories, and epics missing
          acceptance criteria.
        </p>
        <div className="my-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
          <SummaryCard label="No epic" value={coverage.summary.orphans} icon={GitBranch} />
          <SummaryCard label="Empty epics" value={coverage.summary.empty_epics} icon={Layers3} />
          <SummaryCard
            label="Missing AC"
            value={coverage.summary.epics_missing_ac}
            icon={AlertTriangle}
          />
        </div>
        {coverage.summary.total === 0 ? (
          <EmptyNote>
            No coverage gaps — every story has an epic, every epic has stories, and every epic has
            acceptance criteria.
          </EmptyNote>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <CoverageSection title="Stories with no epic" items={coverage.orphans} />
            <CoverageSection title="Epics with no stories" items={coverage.empty_epics} />
            <CoverageSection
              title="Epics missing acceptance criteria"
              items={coverage.epics_missing_ac}
            />
          </div>
        )}
      </section>
    </div>
  );
}

function SummaryCard({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: number;
  icon: typeof Layers3;
}) {
  return (
    <Card className="flex min-w-0 items-center gap-3 p-3">
      <span className="shrink-0 rounded-lg bg-primary/10 p-2 text-primary">
        <Icon aria-hidden className="h-4 w-4" />
      </span>
      <div className="min-w-0 break-words wrap-anywhere">
        <p className="text-xl font-bold leading-none text-foreground">{value}</p>
        <p className="mt-1 text-[11px] text-muted">{label}</p>
      </div>
    </Card>
  );
}

function PriorityBadge({ priority }: { priority: number | null }) {
  return <Badge tone={PRIORITY_TONE[priority ?? 0] ?? 'neutral'}>{priorityLabel(priority)}</Badge>;
}

function CoverageSection({ title, items }: { title: string; items: CoverageGapItem[] }) {
  return (
    <Card as="section" className="min-w-0 break-words wrap-anywhere">
      <h4 className="mb-3 text-sm font-semibold text-foreground">
        {title} <Badge>{items.length}</Badge>
      </h4>
      {items.length === 0 ? (
        <p className="py-2 text-sm text-muted">None</p>
      ) : (
        <ul className="space-y-2">
          {items.map((item) => (
            <li
              key={item.identifier}
              className="min-w-0 rounded-card border border-border bg-background p-3"
            >
              <div className="flex min-w-0 flex-wrap items-center gap-2">
                <span className="min-w-0 text-xs font-semibold text-primary">
                  {item.identifier}
                </span>
                {item.priority != null && <PriorityBadge priority={item.priority} />}
                {item.state && (
                  <Badge tone={getStoryStateTone(item.state) ?? 'neutral'}>{item.state}</Badge>
                )}
              </div>
              <p className="mt-2 text-sm font-medium text-foreground">{item.title}</p>
              <p className="mt-1 text-xs text-muted">{item.detail}</p>
              {item.url && (
                <a
                  href={item.url}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-3 inline-flex min-h-11 w-full items-center justify-center rounded-lg border border-border px-3 py-2 text-xs font-medium text-primary hover:bg-surface-muted sm:w-auto"
                >
                  Open in Linear
                </a>
              )}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

export default BacklogReadinessView;
