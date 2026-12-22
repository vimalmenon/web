import { Card, EmptyNote, ErrorNote, Skeleton } from './ui';
import type { CodeCoverage, CodeSweepRun } from '../lib/helios';

function formatWhen(value?: string | null): string {
  if (!value) return '';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
}

export function nextHourlyRun(now: Date = new Date()): string {
  const next = new Date(now);
  next.setMinutes(0, 0, 0);
  next.setHours(next.getHours() + 1);
  return next.toISOString();
}

function formatPct(value: number): string {
  if (!Number.isFinite(value)) return '0';
  return Number.isInteger(value) ? String(value) : value.toFixed(1).replace(/\.0$/, '');
}

export default function CodeCoveragePanel({
  coverage,
  sweepRuns = [],
  loading = false,
  error = false,
  onRetry,
}: {
  coverage: CodeCoverage | null;
  sweepRuns?: CodeSweepRun[];
  loading?: boolean;
  error?: boolean;
  onRetry?: () => void;
}) {
  if (error) {
    return (
      <ErrorNote onRetry={onRetry}>Could not load code coverage. Use Retry to refresh.</ErrorNote>
    );
  }
  if (loading && coverage === null) {
    return (
      <Card>
        <Skeleton rows={2} label="Loading code coverage" />
      </Card>
    );
  }
  if (coverage === null) {
    return (
      <Card>
        <EmptyNote>No sweep has run yet.</EmptyNote>
      </Card>
    );
  }

  const pct = Math.min(100, Math.max(0, Number(coverage.pct_analysed) || 0));
  const summary = `${formatPct(pct)}% of ${coverage.total_units} units analysed · ${coverage.stale} stale · ${coverage.unknown} unknown`;
  const nextRun = sweepRuns.find((run) => run.next_run_at)?.next_run_at ?? nextHourlyRun();
  const lastSweep = coverage.last_sweep_at ? formatWhen(coverage.last_sweep_at) : 'never';

  return (
    <Card>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h3 className="font-semibold">Code coverage</h3>
          <p className="mt-1 break-words text-sm text-muted">{summary}</p>
        </div>
      </div>
      <div
        role="progressbar"
        aria-label="Code coverage"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
        aria-valuetext={summary}
        className="mt-3 min-w-0"
      >
        <div className="h-2 w-full overflow-hidden rounded-full bg-surface-muted">
          <div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
        </div>
      </div>
      <div className="mt-3 flex flex-col gap-1 text-xs text-muted sm:flex-row sm:flex-wrap sm:gap-4">
        <p className="break-words">
          <span className="font-medium text-foreground">Last sweep:</span> {lastSweep}
        </p>
        <p className="break-words">
          <span className="font-medium text-foreground">Next run:</span> {formatWhen(nextRun)}
        </p>
      </div>
    </Card>
  );
}
