import { useCallback, useEffect, useState } from 'react';
import { Badge, Button, Card, EmptyNote, ErrorNote, PageHeader, Skeleton } from '../components/ui';
import { getAnalytics } from '../lib/helios';
import type { AnalyticsSummary } from '../lib/helios';

function formatPortfolioValue(value: number | null, currency: string): string {
  if (value === null) return '—';
  return `${value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${currency}`;
}

function formatMetric(value: number | null, suffix: string): string {
  if (value === null) return '—';
  return `${value} ${suffix}`;
}

export default function Analytics() {
  const [data, setData] = useState<AnalyticsSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [reloadToken, setReloadToken] = useState(0);

  const reload = useCallback(() => setReloadToken((value) => value + 1), []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(false);
    getAnalytics()
      .then((summary) => {
        if (active) setData(summary);
      })
      .catch(() => {
        if (active) setError(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [reloadToken]);

  const maxLeads = data ? Math.max(1, ...data.leads_per_month.map((entry) => entry.count)) : 1;

  return (
    <>
      <PageHeader
        title="Analytics"
        description="Business analytics from Hestia — monthly leads, response time, and portfolio value."
        actions={
          <Button variant="outline" onClick={reload}>
            Refresh
          </Button>
        }
      />

      {loading ? (
        <Skeleton rows={3} label="Loading analytics" />
      ) : error ? (
        <ErrorNote onRetry={reload}>Unable to load analytics. Try again.</ErrorNote>
      ) : data ? (
        <div className="grid w-full max-w-full grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Card as="section" className="min-w-0 break-words">
            <h2 className="break-words text-sm font-medium text-muted">Response time</h2>
            <p className="mt-2 break-words text-2xl font-semibold">
              {formatMetric(data.response_time_ms, 'ms')}
            </p>
          </Card>
          <Card as="section" className="min-w-0 break-words">
            <h2 className="break-words text-sm font-medium text-muted">Lead response time</h2>
            <p className="mt-2 break-words text-2xl font-semibold">
              {formatMetric(data.lead_response_time_hours, 'h')}
            </p>
          </Card>
          <Card as="section" className="min-w-0 break-words">
            <h2 className="break-words text-sm font-medium text-muted">Portfolio value</h2>
            <p className="mt-2 break-words text-2xl font-semibold">
              {formatPortfolioValue(data.portfolio_value, data.portfolio_currency)}
            </p>
          </Card>

          <Card as="section" className="min-w-0 break-words sm:col-span-2 lg:col-span-3">
            <h2 className="break-words text-base font-semibold">Leads per month</h2>
            {data.leads_per_month.length === 0 ? (
              <div className="mt-3">
                <EmptyNote>No monthly lead data yet.</EmptyNote>
              </div>
            ) : (
              <div
                data-testid="leads-per-month-chart"
                role="img"
                aria-label="Leads per month chart"
                className="mt-3 flex min-h-32 items-end gap-2 overflow-hidden"
              >
                {data.leads_per_month.map((entry) => (
                  <div
                    key={entry.month}
                    className="flex min-w-0 flex-1 flex-col items-center gap-1"
                  >
                    <div
                      className="w-full rounded-t bg-primary/70"
                      style={{ height: `${Math.round((entry.count / maxLeads) * 80) + 4}px` }}
                    />
                    <span className="break-all text-[11px] text-muted">{entry.month}</span>
                    <span className="text-xs font-medium">{entry.count}</span>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {data.degraded.length > 0 && (
            <Card as="section" className="min-w-0 break-words sm:col-span-2 lg:col-span-3">
              <h2 className="break-words text-base font-semibold">Degraded sources</h2>
              <div className="mt-2 flex flex-wrap gap-2">
                {data.degraded.map((source) => (
                  <Badge key={source} tone="warning">
                    {source}
                  </Badge>
                ))}
              </div>
            </Card>
          )}

          {data.generated_at && (
            <p className="break-words text-xs text-muted sm:col-span-2 lg:col-span-3">
              Generated at {data.generated_at}
            </p>
          )}
        </div>
      ) : null}
    </>
  );
}
