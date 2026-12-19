import { BarChart3, RefreshCw } from 'lucide-react';
import { Badge, Button, Card, EmptyNote, ErrorNote, Skeleton } from './ui';
import { DEFAULT_REFRESH_INTERVAL_MS, useAutoRefresh } from '../hooks/useAutoRefresh';
import { getLeadStageCounts, type LeadStageCountsResponse } from '../lib/helios';

export const LEAD_STAGE_ORDER = [
  'discovery',
  'contacted',
  'qualified',
  'won',
  'not_interested',
] as const;

function stageLabel(stage: string): string {
  return stage.replace(/_/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export function LeadStageCounts() {
  const { data, loading, error, refresh } = useAutoRefresh<LeadStageCountsResponse>(
    async () => getLeadStageCounts(),
    { intervalMs: DEFAULT_REFRESH_INTERVAL_MS }
  );
  const empty = data?.total === 0 && Object.values(data.counts).every((count) => count === 0);

  return (
    <Card as="section" aria-labelledby="lead-stage-counts-heading" className="min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <h3
            id="lead-stage-counts-heading"
            className="flex min-w-0 items-center gap-2 break-words wrap-anywhere text-base font-semibold text-primary"
          >
            <BarChart3 aria-hidden className="h-4 w-4 shrink-0" />
            Lead Pipeline
          </h3>
          <Badge>{data?.total ?? 0} leads</Badge>
        </div>
        <Button
          variant="outline"
          size="sm"
          className="min-h-11 min-w-11 shrink-0"
          onClick={() => void refresh()}
          aria-label="Refresh lead stage counts"
        >
          <RefreshCw aria-hidden className="h-4 w-4" />
          Refresh
        </Button>
      </div>
      {loading ? (
        <Skeleton rows={1} />
      ) : error ? (
        <ErrorNote onRetry={() => void refresh()}>Could not load lead stage counts.</ErrorNote>
      ) : empty ? (
        <EmptyNote>No leads in the pipeline yet.</EmptyNote>
      ) : data ? (
        <dl className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
          {LEAD_STAGE_ORDER.map((stage) => {
            const label = stageLabel(stage);
            const count = data.counts[stage] ?? 0;
            return (
              <div
                key={stage}
                data-testid={`lead-stage-${stage}`}
                className="min-w-0 rounded-lg border border-border bg-background p-3"
              >
                <dt className="break-words text-xs font-medium text-muted">{label}</dt>
                <dd
                  className="mt-1 text-2xl font-semibold text-foreground"
                  aria-label={`${label} leads: ${count}`}
                >
                  {count}
                </dd>
              </div>
            );
          })}
        </dl>
      ) : null}
    </Card>
  );
}
