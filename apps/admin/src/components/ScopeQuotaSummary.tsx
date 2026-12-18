import { Flag } from 'lucide-react';
import { Badge, Skeleton } from './ui';
import type { ScopeAllocations, ScopeQuotaResponse } from '../lib/oracle';
import { buildQuotaSummary, formatPct } from '../lib/scopeQuota';

interface ScopeQuotaSummaryProps {
  allocations: ScopeAllocations;
  quota: ScopeQuotaResponse | null;
  loading?: boolean;
  labels?: Record<string, string>;
}

function storyCount(count: number): string {
  return `${count} ${count === 1 ? 'story' : 'stories'}`;
}

export default function ScopeQuotaSummary({
  allocations,
  quota,
  loading = false,
  labels,
}: ScopeQuotaSummaryProps) {
  if (loading) {
    return (
      <section className="mt-5 min-w-0" aria-labelledby="allocation-quota-heading">
        <h4 id="allocation-quota-heading" className="break-words text-sm font-semibold">
          Allocation quota
        </h4>
        <div className="mt-3">
          <Skeleton rows={2} />
        </div>
      </section>
    );
  }

  if (quota === null) {
    return (
      <section className="mt-5 min-w-0" aria-labelledby="allocation-quota-heading">
        <h4 id="allocation-quota-heading" className="break-words text-sm font-semibold">
          Allocation quota
        </h4>
        <p className="mt-2 break-words text-sm text-muted">
          Actual allocation share is unavailable right now.
        </p>
      </section>
    );
  }

  const summary = buildQuotaSummary(allocations, quota, labels);
  return (
    <section className="mt-5 min-w-0" aria-labelledby="allocation-quota-heading">
      <h4 id="allocation-quota-heading" className="break-words text-sm font-semibold">
        Allocation quota (last {summary.windowDays} days)
      </h4>
      <p className="mt-1 flex items-center gap-1 break-words text-xs text-muted">
        <Flag aria-hidden className="h-3.5 w-3.5 shrink-0" />
        <span>Flag tolerance: ±{summary.tolerancePct}pt</span>
      </p>
      <ul className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {summary.lines.map((line) => (
          <li
            key={line.name}
            className="flex min-w-0 flex-wrap items-center gap-2 break-words text-sm"
          >
            <span className="min-w-0 break-words font-medium">{line.label}</span>
            <span className="min-w-0 break-words text-muted">
              Target {formatPct(line.targetPct)} · Actual {formatPct(line.actualPct)} ·{' '}
              {storyCount(line.actualCount)}
            </span>
            <Badge
              tone={line.status === 'on-target' ? 'success' : 'warning'}
              className="max-w-full"
            >
              {line.statusLabel}
            </Badge>
          </li>
        ))}
      </ul>
      {summary.untaggedCount > 0 && (
        <p className="mt-3 break-words text-sm text-muted">
          Untagged {formatPct(summary.untaggedPct)} ({storyCount(summary.untaggedCount)})
        </p>
      )}
      <p className="mt-2 break-words text-xs text-muted">
        Based on {summary.totalStories} open stories in the last {summary.windowDays} days.
      </p>
    </section>
  );
}
