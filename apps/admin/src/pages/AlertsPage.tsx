import { useEffect, useState } from 'react';
import { BellRing } from 'lucide-react';
import { ackAlert, getAlerts, muteAlert, snoozeAlert } from '../lib/helios';
import type { Alert } from '../lib/helios';
import AlertRoutingSettings from '../components/AlertRoutingSettings';
import { EmptyNote, ErrorNote, RelatedLinks, Skeleton } from '../components/ui';

function severityClass(severity: Alert['severity']): string {
  switch (severity) {
    case 'critical':
      return 'bg-danger text-primary-foreground';
    case 'warning':
      return 'bg-warning text-primary-foreground';
    default:
      return 'bg-muted text-foreground';
  }
}

function formatLabels(labels: Record<string, string>): string {
  const skip = new Set(['alertname', 'alertstate', 'severity']);
  return Object.entries(labels)
    .filter(([k]) => !skip.has(k))
    .map(([k, v]) => `${k}=${v}`)
    .join(' · ');
}

export default function AlertsPage() {
  const [alerts, setAlerts] = useState<Alert[] | null>(null);
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);

  const load = async () => {
    setError(false);
    setAlerts(null);
    try {
      setAlerts(await getAlerts());
    } catch {
      setError(true);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const run = async (id: string, action: () => Promise<void>) => {
    setBusy(id);
    try {
      await action();
      await load();
    } catch {
      setError(true);
    } finally {
      setBusy(null);
    }
  };

  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight">System alerts</h1>
      <p className="mt-1 max-w-3xl text-sm text-muted">
        Unified alert feed from Prometheus, with acknowledge, mute, and snooze.
      </p>
      <RelatedLinks
        links={[{ to: '/notifications', label: 'Your notifications', icon: BellRing }]}
      />

      <div className="mt-4">
        <button
          type="button"
          onClick={() => void load()}
          className="rounded bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90"
        >
          Refresh
        </button>
      </div>

      <div className="mt-4">
        {error ? (
          <ErrorNote onRetry={() => void load()}>Could not load alerts.</ErrorNote>
        ) : alerts === null ? (
          <Skeleton rows={4} label="Loading alerts" />
        ) : alerts.length === 0 ? (
          <EmptyNote>No firing alerts. 🎉</EmptyNote>
        ) : (
          <>
            <p className="text-xs text-muted">
              {alerts.length} firing alert{alerts.length === 1 ? '' : 's'}
            </p>
            <ul className="mt-2 space-y-2">
              {alerts.map((alert) => (
                <li key={alert.id} className="rounded-card border border-border bg-surface p-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded px-2 py-0.5 text-[11px] font-semibold uppercase ${severityClass(alert.severity)}`}
                    >
                      {alert.severity}
                    </span>
                    <span className="font-semibold">{alert.name}</span>
                    {alert.acknowledged && <span className="text-xs text-muted">· acked</span>}
                    {alert.muted_until && <span className="text-xs text-warning">· muted</span>}
                    {alert.snoozed_until && <span className="text-xs text-muted">· snoozed</span>}
                  </div>

                  {formatLabels(alert.labels) && (
                    <p className="mt-1 font-mono text-xs text-muted">
                      {formatLabels(alert.labels)}
                    </p>
                  )}

                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={busy === alert.id}
                      onClick={() => void run(alert.id, () => ackAlert(alert.id))}
                      className="rounded border border-border bg-surface px-3 py-1 text-xs font-medium text-foreground hover:bg-surface-muted disabled:opacity-50"
                    >
                      Acknowledge
                    </button>
                    <button
                      type="button"
                      disabled={busy === alert.id}
                      onClick={() => void run(alert.id, () => muteAlert(alert.id, 60))}
                      className="rounded border border-border bg-surface px-3 py-1 text-xs font-medium text-foreground hover:bg-surface-muted disabled:opacity-50"
                    >
                      Mute 1h
                    </button>
                    <button
                      type="button"
                      disabled={busy === alert.id}
                      onClick={() => void run(alert.id, () => snoozeAlert(alert.id, 60))}
                      className="rounded border border-border bg-surface px-3 py-1 text-xs font-medium text-foreground hover:bg-surface-muted disabled:opacity-50"
                    >
                      Snooze 1h
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>

      <div className="mt-8">
        <h3 className="text-lg font-semibold">Routing &amp; escalation</h3>
        <p className="mt-1 max-w-3xl text-sm text-muted">
          Direct each severity tier to the right channels and set its acknowledgement SLA.
        </p>
        <div className="mt-4">
          <AlertRoutingSettings />
        </div>
      </div>
    </div>
  );
}
