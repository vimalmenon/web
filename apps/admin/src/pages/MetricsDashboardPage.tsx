import { useState } from 'react';
import { Badge } from '../components/ui';
import { freshness, getServiceMetrics } from '../lib/helios';
import type { MetricSeries, ServiceMetrics } from '../lib/helios';

const SERVICES = [
  'angelos',
  'athena',
  'atlas',
  'clio',
  'helios',
  'hermes',
  'hestia',
  'iris',
  'orpheus',
  'pythia',
  'sophia',
] as const;

const TIME_RANGES = [
  { label: '15 minutes', range: '15m', step: '15s' },
  { label: '1 hour', range: '1h', step: '1m' },
  { label: '6 hours', range: '6h', step: '5m' },
  { label: '24 hours', range: '24h', step: '15m' },
];

function capitalize(name: string): string {
  return name.charAt(0).toUpperCase() + name.slice(1);
}

function formatValue(value: number, unit: string): string {
  if (unit === 'bytes') {
    if (value >= 1024 ** 3) return `${(value / 1024 ** 3).toFixed(2)} GiB`;
    if (value >= 1024 ** 2) return `${(value / 1024 ** 2).toFixed(1)} MiB`;
    if (value >= 1024) return `${(value / 1024).toFixed(1)} KiB`;
    return `${value.toFixed(0)} B`;
  }
  if (unit === 'bytes/s') {
    if (value >= 1024 ** 2) return `${(value / 1024 ** 2).toFixed(1)} MiB/s`;
    if (value >= 1024) return `${(value / 1024).toFixed(1)} KiB/s`;
    return `${value.toFixed(0)} B/s`;
  }
  if (unit === 'cores') return `${value.toFixed(3)} cores`;
  if (unit === 'count') return `${value.toFixed(0)}`;
  return `${value.toFixed(2)} ${unit}`;
}

function Sparkline({ series }: { series: MetricSeries }) {
  const { values } = series;
  if (values.length < 2) {
    return <div className="h-10 w-full text-xs text-muted">no data</div>;
  }
  const w = 100;
  const h = 36;
  const min = Math.min(...values.map((v) => v.value));
  const max = Math.max(...values.map((v) => v.value));
  const span = max - min || 1;
  const points = values
    .map((v, i) => `${(i / (values.length - 1)) * w},${h - ((v.value - min) / span) * h}`)
    .join(' ');
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="h-10 w-full" preserveAspectRatio="none">
      <polyline
        points={points}
        fill="none"
        stroke="var(--color-primary, #6366f1)"
        strokeWidth="1.5"
      />
    </svg>
  );
}

export default function MetricsDashboardPage() {
  const [service, setService] = useState('hestia');
  const [rangeIdx, setRangeIdx] = useState(1); // 1 hour
  const [data, setData] = useState<ServiceMetrics | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);

  const load = async (idx: number = rangeIdx) => {
    setLoading(true);
    setError(false);
    try {
      const t = TIME_RANGES[idx];
      setData(await getServiceMetrics(service, t.range, t.step));
    } catch {
      setError(true);
      setData(null);
    } finally {
      setLoading(false);
    }
  };

  const current = (series: MetricSeries): string =>
    series.values.length
      ? formatValue(series.values[series.values.length - 1].value, series.unit)
      : '—';

  return (
    <div>
      <h2 className="text-2xl font-bold tracking-tight">Metrics</h2>
      <p className="mt-1 max-w-3xl text-sm text-muted">
        Key Prometheus metrics charted per service, so trends are visible at a glance.
      </p>

      <div className="mt-4 flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1 text-xs text-muted">
          Service
          <select
            value={service}
            onChange={(e) => setService(e.target.value)}
            className="rounded border border-border bg-surface px-3 py-2 text-sm text-foreground"
          >
            {SERVICES.map((s) => (
              <option key={s} value={s}>
                {capitalize(s)}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1 text-xs text-muted">
          Time range
          <select
            value={rangeIdx}
            onChange={(e) => {
              setRangeIdx(Number(e.target.value));
            }}
            className="rounded border border-border bg-surface px-3 py-2 text-sm text-foreground"
          >
            {TIME_RANGES.map((t, i) => (
              <option key={t.range} value={i}>
                {t.label}
              </option>
            ))}
          </select>
        </label>

        <button
          type="button"
          onClick={() => void load()}
          disabled={loading}
          className="rounded bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:opacity-50"
        >
          {loading ? 'Loading…' : 'Load metrics'}
        </button>
      </div>

      {error && <p className="mt-4 text-sm text-danger">Could not load metrics.</p>}

      {data && (
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {data.metrics.map((series) => {
            const last = series.values[series.values.length - 1];
            const f = last ? freshness(last.ts * 1000) : null;

            return (
              <div key={series.key} className="rounded-card border border-border bg-surface p-4">
                <div className="flex items-baseline justify-between">
                  <h3 className="text-sm font-semibold">{series.label}</h3>
                  <span className="font-mono text-sm text-primary">{current(series)}</span>
                </div>
                <div className="mt-3">
                  <Sparkline series={series} />
                </div>
                <p className="mt-1 text-[11px] text-muted">
                  {series.values.length} points · {series.unit}
                  {f && (
                    <>
                      {' · '}updated {f.label}
                      {f.stale && <Badge tone="warning">stale</Badge>}
                    </>
                  )}
                </p>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
