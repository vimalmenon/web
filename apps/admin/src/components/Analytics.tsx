import { useEffect, useState } from 'react';
import { getAnalytics, type AnalyticsSummary } from '../lib/helios';
import { Badge, Button, Card, EmptyNote, ErrorNote, PageHeader, Skeleton } from './ui';

const portfolioFormat = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export default function Analytics() {
  const [data, setData] = useState<AnalyticsSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [reloadToken, setReloadToken] = useState(0);
  const reload = () => setReloadToken((token) => token + 1);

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

  const leads = data?.leads_per_month ?? [];
  const maxCount = leads.reduce((max, entry) => Math.max(max, entry.count), 1);

  return (
    <div>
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
        <div className="space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <Card className="min-w-0">
              <h2 className="text-sm font-medium text-muted">Response time</h2>
              <p className="mt-1 break-words text-xl font-semibold">
                {data.response_time_ms === null ? '—' : `${data.response_time_ms} ms`}
              </p>
            </Card>
            <Card className="min-w-0">
              <h2 className="text-sm font-medium text-muted">Lead response time</h2>
              <p className="mt-1 break-words text-xl font-semibold">
                {data.lead_response_time_hours === null
                  ? '—'
                  : `${data.lead_response_time_hours} h`}
              </p>
            </Card>
            <Card className="min-w-0">
              <h2 className="text-sm font-medium text-muted">Portfolio value</h2>
              <p className="mt-1 break-words text-xl font-semibold">
                {data.portfolio_value === null
                  ? '—'
                  : `${portfolioFormat.format(data.portfolio_value)} ${data.portfolio_currency}`}
              </p>
            </Card>
            <Card className="min-w-0 sm:col-span-2 lg:col-span-3">
              <h2 className="mb-3 text-sm font-medium text-muted">Leads per month</h2>
              {leads.length === 0 ? (
                <EmptyNote>No monthly lead data yet.</EmptyNote>
              ) : (
                <div
                  role="img"
                  aria-label="Leads per month chart"
                  aria-description={leads
                    .map(({ month, count }) => `${month}: ${count}`)
                    .join('; ')}
                  data-testid="leads-per-month-chart"
                >
                  <ul className="space-y-2">
                    {leads.map(({ month, count }) => (
                      <li key={month}>
                        <div className="flex justify-between gap-2 text-sm">
                          <span>{month}</span>
                          <span>{count}</span>
                        </div>
                        <div className="mt-1 rounded-full bg-surface-muted">
                          <div
                            className="h-2 rounded-full bg-primary"
                            style={{ width: `${(count / maxCount) * 100}%` }}
                          />
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </Card>
          </div>
          {data.degraded.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 text-sm text-muted">
              <span>Degraded sources:</span>
              {data.degraded.map((source) => (
                <Badge key={source} tone="warning" wrap>
                  {source}
                </Badge>
              ))}
            </div>
          )}
          {data.generated_at && (
            <p className="break-words text-sm text-muted">Generated at: {data.generated_at}</p>
          )}
        </div>
      ) : null}
    </div>
  );
}
