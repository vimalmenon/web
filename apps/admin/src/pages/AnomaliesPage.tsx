import { useCallback, useEffect, useState } from 'react';
import { ExternalLink, RefreshCw } from 'lucide-react';
import { getAnomalies, type Anomaly } from '../lib/helios';
import {
  Badge,
  Button,
  EmptyNote,
  ErrorNote,
  PageHeader,
  Skeleton,
  type Tone,
} from '../components/ui';

const SEVERITY_TONE: Record<string, Tone> = {
  info: 'neutral',
  warning: 'warning',
  critical: 'danger',
};

export default function AnomaliesPage() {
  const [anomalies, setAnomalies] = useState<Anomaly[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      setAnomalies(await getAnomalies());
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return (
    <div className="mx-auto w-full">
      <PageHeader
        title="Anomalies"
        description="Cluster anomalies with a probable cause, deep-linked to logs and metrics."
        actions={
          <Button variant="outline" size="sm" onClick={() => void refresh()} disabled={loading}>
            <RefreshCw aria-hidden className="h-3.5 w-3.5" />
            Refresh
          </Button>
        }
      />

      {error && <ErrorNote>Could not reach the anomaly backend.</ErrorNote>}

      {loading ? (
        <Skeleton rows={3} />
      ) : anomalies.length === 0 ? (
        <EmptyNote>No anomalies detected. The cluster looks healthy.</EmptyNote>
      ) : (
        <ul className="space-y-3">
          {anomalies.map((a, i) => (
            <li
              key={`${a.service}-${a.metric}-${i}`}
              className="rounded-card border border-border bg-surface p-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-foreground">{a.service}</p>
                  <p className="text-xs text-muted">{a.metric}</p>
                </div>
                <Badge tone={SEVERITY_TONE[a.severity] ?? 'neutral'}>{a.severity}</Badge>
              </div>

              <p className="mt-2 text-sm text-foreground">
                <span className="font-mono">{a.value}</span>{' '}
                <span className="text-muted">vs baseline {a.baseline}</span>
              </p>

              {a.cause && <p className="mt-2 text-sm leading-relaxed text-foreground">{a.cause}</p>}

              <div className="mt-3 flex flex-wrap gap-3">
                {a.grafana_url && (
                  <a
                    href={a.grafana_url}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-1 text-xs text-primary hover:underline"
                  >
                    <ExternalLink aria-hidden className="h-3 w-3" /> Grafana
                  </a>
                )}
                {a.loki_url && (
                  <a
                    href={a.loki_url}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-1 text-xs text-primary hover:underline"
                  >
                    <ExternalLink aria-hidden className="h-3 w-3" /> Loki
                  </a>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
