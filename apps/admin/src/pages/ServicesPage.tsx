import { useCallback, useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { Badge, Button, EmptyNote, ErrorNote, PageHeader, Skeleton } from '../components/ui';
import type { Tone } from '../components/ui';
import { API_BASE } from '../lib/helios';

interface ServiceStatus {
  name: string;
  status: 'up' | 'down' | 'error';
  latency_ms: number | null;
  error: string | null;
  url: string;
  response_status: number | null;
  checked_at: string;
}

/** Status is a tone on the shared Badge plus a dot, never a bare colour. */
const statusTone = (status: ServiceStatus['status']): Tone => {
  switch (status) {
    case 'up':
      return 'success';
    case 'down':
      return 'danger';
    case 'error':
      return 'warning';
  }
};

const statusDot = (status: ServiceStatus['status']): string => {
  switch (status) {
    case 'up':
      return 'bg-success';
    case 'down':
      return 'bg-danger';
    case 'error':
      return 'bg-warning';
  }
};

function formatLatency(ms: number | null): string {
  if (ms === null) return '—';
  if (ms < 1) return '<1ms';
  if (ms < 1000) return `${Math.round(ms)}ms`;
  return `${(ms / 1000).toFixed(1)}s`;
}

function ServiceRow({ service }: { service: ServiceStatus }) {
  return (
    <tr
      className={[
        'border-b border-border/60 last:border-0 hover:bg-surface-muted/40',
        service.status === 'up' ? '' : 'opacity-[0.85]',
      ].join(' ')}
    >
      <th scope="row" className="whitespace-nowrap px-3 py-2 text-left align-middle">
        <span className="flex items-center gap-2 text-sm font-semibold">
          <span
            aria-hidden
            className={`h-2 w-2 shrink-0 rounded-full ${statusDot(service.status)}`}
          />
          {service.name}
        </span>
      </th>
      <td className="whitespace-nowrap px-3 py-2 align-middle">
        <Badge tone={statusTone(service.status)}>{service.status.toUpperCase()}</Badge>
      </td>
      <td className="whitespace-nowrap px-3 py-2 align-middle tabular-nums">
        {formatLatency(service.latency_ms)}
      </td>
      <td className="px-3 py-2 align-middle">
        {service.error ? (
          <span className="block max-w-[300px] text-xs text-danger">{service.error}</span>
        ) : (
          <span className="text-xs text-muted">HTTP {service.response_status}</span>
        )}
      </td>
      <td className="whitespace-nowrap px-3 py-2 align-middle text-xs text-muted">
        {new Date(service.checked_at).toLocaleTimeString()}
      </td>
    </tr>
  );
}

export function ServicesPage() {
  const [services, setServices] = useState<ServiceStatus[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const fetchStatus = useCallback(async (silent: boolean = false) => {
    if (!silent) setLoading(true);
    else setRefreshing(true);
    setError(null);
    try {
      const resp = await fetch(`${API_BASE}/api/v1/services/status`);
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const data = await resp.json();
      setServices(data.services ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load service status');
    }
    setLoading(false);
    setRefreshing(false);
  }, []);

  useEffect(() => {
    fetchStatus();
  }, [fetchStatus]);

  // Auto-refresh every 30 seconds
  useEffect(() => {
    const interval = setInterval(() => fetchStatus(true), 30000);
    return () => clearInterval(interval);
  }, [fetchStatus]);

  const rows = services ?? [];
  const upCount = rows.filter((s) => s.status === 'up').length;
  const totalCount = rows.length;

  if (loading) {
    return (
      <div>
        <PageHeader title="Service Health" description="Checking every microservice…" />
        <Skeleton rows={5} />
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="Service Health"
        description={`${upCount} / ${totalCount} services healthy`}
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={() => fetchStatus(true)}
            className={refreshing ? 'text-warning' : ''}
          >
            <RefreshCw aria-hidden className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            {refreshing ? 'Refreshing…' : 'Auto-refresh 30s'}
          </Button>
        }
      />

      {error && (
        <div className="mb-4">
          <ErrorNote>{error}</ErrorNote>
        </div>
      )}

      {rows.length === 0 ? (
        <EmptyNote>No services returned from the status endpoint.</EmptyNote>
      ) : (
        <div className="overflow-hidden rounded-card border border-border bg-surface">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] border-collapse text-sm">
              <thead>
                <tr className="border-b border-border bg-surface-muted/50 text-left">
                  {['Service', 'Status', 'Latency', 'Response', 'Checked'].map((header) => (
                    <th
                      key={header}
                      scope="col"
                      className="whitespace-nowrap px-3 py-2 text-xs font-semibold uppercase tracking-wide text-muted"
                    >
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((service) => (
                  <ServiceRow key={service.name} service={service} />
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
