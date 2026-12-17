import { useState } from 'react';
import { Badge, EmptyNote, ErrorNote, Skeleton } from '../components/ui';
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

function TelemetryBadge({ state }: { state: 'fresh' | 'stale' | 'no_data' }) {
  if (state === 'no_data') return <Badge tone="danger">no data</Badge>;
  if (state === 'stale') return <Badge tone="warning">stale</Badge>;
  return <Badge tone="success">live</Badge>;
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
  const [attempted, setAttempted] = useState(false);

  const load = async (idx: number = rangeIdx) => {
    setAttempted(true);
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
            className="h-11 rounded border border-border bg-surface px-3 py-2 text-sm text-foreground"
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
            className="h-11 rounded border border-border bg-surface px-3 py-2 text-sm text-foreground"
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
          className="inline-flex h-11 items-center justify-center rounded bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:opacity-50"
        >
          {loading ? 'Loading…' : 'Load metrics'}
        </button>
      </div>

      {loading ? (
        <div className="mt-4">
          <Skeleton rows={3} />
        </div>
      ) : error ? (
        <div className="mt-4">
          <ErrorNote onRetry={() => void load()}>Could not load metrics.</ErrorNote>
        </div>
      ) : !attempted && !data ? (
        <div className="mt-4">
          <EmptyNote>Select a service and time range, then load metrics.</EmptyNote>
        </div>
      ) : null}

      {data && (
        <>
          {data.telemetry && (
            <div className="mt-4 flex items-center gap-2 text-sm">
              <TelemetryBadge state={data.telemetry.state} />
              <span className="text-muted">
                {data.telemetry.state === 'no_data'
                  ? 'No telemetry received — collectors may be down.'
                  : data.telemetry.state === 'stale'
                    ? 'Telemetry is stale — latest sample is older than expected.'
                    : 'Telemetry is live.'}
              </span>
            </div>
          )}
          {data.metrics.length === 0 ? (
            <div className="mt-4">
              <EmptyNote>No metrics available for this service and range.</EmptyNote>
            </div>
          ) : (
            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {data.metrics.map((series) => {
                const last = series.values[series.values.length - 1];
                const f = last ? freshness(last.ts * 1000) : null;

                return (
                  <div
                    key={series.key}
                    className="rounded-card border border-border bg-surface p-4"
                  >
                    <div className="flex items-baseline justify-between">
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-semibold">{series.label}</h3>
                        <TelemetryBadge state={series.state ?? 'fresh'} />
                      </div>
                      <span className="font-mono text-sm text-primary">{current(series)}</span>
                    </div>
                    <div className="mt-3">
                      <Sparkline series={series} />
                    </div>
                    <p className="mt-1 text-[11px] text-muted">
                      {series.point_count ?? series.values.length} points · {series.unit}
                      {f && <> · updated {f.label}</>}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}

// TODO(a11y-contrast, COM-2141): WCAG AA contrast / colour-only audit of
// MetricsDashboardPage.tsx (audit 2026-12-18). Contrast failures:
// - Page description, filter labels, telemetry status text and 11px point
//   metadata `text-muted` #64748b on `bg-background` #f3f7fa = 4.42:1
//   (< 4.5:1) outside white Cards.
// - `border-border` #e2e8f0 on `bg-surface` #ffffff = 1.23:1 (< 3:1 UI
//   boundary) for select/input and metric cards.
// Passing: text-primary-foreground on bg-primary 5.03:1, text-primary #0e7490
// on bg-surface 5.36:1, text-foreground 17.85:1, text-muted on bg-surface
// 4.76:1, TelemetryBadge tone text >= 4.68:1.
// Colour-only signalling: none found — TelemetryBadge renders "live", "stale"
// or "no data" text next to each tone colour.
