import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, GitBranch, Layers3, RefreshCw } from 'lucide-react';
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
import { getCoverageGaps } from '../lib/helios';
import type { CoverageGapItem, CoverageGaps } from '../lib/helios';
import { PRIORITY_TONE, getStoryStateTone, priorityLabel } from '../lib/po';

export default function CoverageGapsPage() {
  const [coverageGaps, setCoverageGaps] = useState<CoverageGaps | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      setCoverageGaps(await getCoverageGaps());
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const hasGaps =
    coverageGaps !== null &&
    (coverageGaps.orphans.length > 0 ||
      coverageGaps.empty_epics.length > 0 ||
      coverageGaps.epics_missing_ac.length > 0);

  return (
    <div className="mx-auto w-full max-w-full">
      <PONav />
      <PageHeader
        title="Coverage gaps"
        description="Epic-coverage gaps — stories with no epic, epics with no stories, and epics missing acceptance criteria."
        actions={
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button
              variant="outline"
              size="sm"
              className="w-full sm:w-auto"
              onClick={() => void refresh()}
              disabled={loading}
            >
              <RefreshCw aria-hidden className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              {loading ? 'Refreshing…' : 'Refresh'}
            </Button>
          </div>
        }
      />

      {error && (
        <ErrorNote onRetry={() => void refresh()}>
          Could not reach the product-owner backend.
        </ErrorNote>
      )}

      {loading && !coverageGaps ? (
        <Card className="mt-6">
          <Skeleton rows={7} />
        </Card>
      ) : coverageGaps ? (
        <>
          <div className="mt-6 grid grid-cols-1 gap-2 sm:grid-cols-3">
            <SummaryCard
              label="No epic"
              value={coverageGaps.summary.orphans}
              icon={GitBranch}
              tone="warning"
            />
            <SummaryCard
              label="Empty epics"
              value={coverageGaps.summary.empty_epics}
              icon={Layers3}
              tone="neutral"
            />
            <SummaryCard
              label="Missing AC"
              value={coverageGaps.summary.epics_missing_ac}
              icon={AlertTriangle}
              tone="warning"
            />
          </div>

          {!hasGaps ? (
            <div className="mt-3">
              <EmptyNote>
                No coverage gaps — every story has an epic, every epic has stories, and every epic
                has acceptance criteria.
              </EmptyNote>
            </div>
          ) : (
            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <CoverageSection
                title="Stories with no epic"
                items={coverageGaps.orphans}
                count={coverageGaps.summary.orphans}
              />
              <CoverageSection
                title="Epics with no stories"
                items={coverageGaps.empty_epics}
                count={coverageGaps.summary.empty_epics}
              />
              <CoverageSection
                title="Epics missing acceptance criteria"
                items={coverageGaps.epics_missing_ac}
                count={coverageGaps.summary.epics_missing_ac}
              />
            </div>
          )}
        </>
      ) : null}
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

function CoverageSection({
  title,
  items,
  count,
}: {
  title: string;
  items: CoverageGapItem[];
  count: number;
}) {
  return (
    <Card as="section">
      <h3 className="mb-3 break-words text-sm font-semibold text-foreground">
        {title} <Badge>{count}</Badge>
      </h3>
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
                <span className="text-xs font-semibold text-primary">{item.identifier}</span>
                {item.priority !== undefined && (
                  <Badge tone={PRIORITY_TONE[item.priority ?? 0] ?? 'neutral'}>
                    {priorityLabel(item.priority)}
                  </Badge>
                )}
                {item.state && (
                  <Badge tone={getStoryStateTone(item.state) ?? 'neutral'}>{item.state}</Badge>
                )}
              </div>
              <p className="mt-2 break-words text-sm font-medium text-foreground">{item.title}</p>
              {item.detail && <p className="mt-1 break-words text-xs text-muted">{item.detail}</p>}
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
