import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import { Badge, Card, EmptyNote, ErrorNote, PageHeader, Skeleton } from '../components/ui';
import { getAlerts, getHealthProbes } from '../lib/helios';
import { OBSERVABILITY_HUB } from '../nav/hubs';

export default function ObservabilityHubPage() {
  const [alertCount, setAlertCount] = useState<number | null>(null);
  const [alertsUnavailable, setAlertsUnavailable] = useState(false);
  const [probeCounts, setProbeCounts] = useState<{ ok: number; fail: number } | null>(null);
  const [probesUnavailable, setProbesUnavailable] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setAlertsUnavailable(false);
    setAlertCount(null);
    setProbesUnavailable(false);
    setProbeCounts(null);

    const loadAlerts = async () => {
      try {
        const alerts = await getAlerts();
        if (active) setAlertCount(alerts.filter((alert) => !alert.acknowledged).length);
      } catch {
        if (active) setAlertsUnavailable(true);
      }
    };

    const loadProbes = async () => {
      try {
        const { probes } = await getHealthProbes();
        if (active) {
          setProbeCounts({
            ok: probes.filter((probe) => probe.status === 'ok').length,
            fail: probes.filter((probe) => probe.status === 'fail').length,
          });
        }
      } catch {
        if (active) setProbesUnavailable(true);
      }
    };

    void loadAlerts();
    void loadProbes();

    return () => {
      active = false;
    };
  }, [reloadKey]);

  return (
    <>
      <h1 className="sr-only">Observability</h1>
      <PageHeader title="Observability" description={OBSERVABILITY_HUB.description} />

      <section aria-labelledby="observability-summary" className="mb-6">
        <h2 id="observability-summary" className="sr-only">
          At a glance
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Card as="section">
            <div className="flex items-center justify-between gap-3">
              <h3 className="font-semibold">Alerts</h3>
              {alertCount !== null && (
                <Badge tone={alertCount > 0 ? 'danger' : 'success'}>
                  {alertCount > 0 ? 'Firing' : 'Clear'}
                </Badge>
              )}
            </div>
            <div className="mt-3 text-sm text-muted">
              {alertsUnavailable ? (
                <ErrorNote onRetry={() => setReloadKey((key) => key + 1)}>
                  Alerts unavailable
                </ErrorNote>
              ) : alertCount === null ? (
                <Skeleton rows={1} />
              ) : alertCount > 0 ? (
                `${alertCount} firing alerts`
              ) : (
                <EmptyNote>No firing alerts</EmptyNote>
              )}
            </div>
          </Card>

          <Card as="section">
            <div className="flex items-center justify-between gap-3">
              <h3 className="font-semibold">Health probes</h3>
              {probeCounts && (
                <Badge tone={probeCounts.fail === 0 ? 'success' : 'danger'}>
                  {probeCounts.fail === 0 ? 'Healthy' : 'Degraded'}
                </Badge>
              )}
            </div>
            <div className="mt-3 text-sm text-muted">
              {probesUnavailable ? (
                <ErrorNote onRetry={() => setReloadKey((key) => key + 1)}>
                  Probes unavailable
                </ErrorNote>
              ) : probeCounts === null ? (
                <Skeleton rows={1} />
              ) : probeCounts.ok + probeCounts.fail === 0 ? (
                <EmptyNote>No health probes reported</EmptyNote>
              ) : (
                `${probeCounts.ok} ok · ${probeCounts.fail} failing`
              )}
            </div>
          </Card>
        </div>
      </section>

      <section aria-labelledby="observability-routes">
        <h2 id="observability-routes" className="sr-only">
          Observability tools
        </h2>
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {OBSERVABILITY_HUB.children.map((route) => {
            const Icon = route.icon;
            return (
              <li key={route.id}>
                <Card className="h-full">
                  <Link
                    to={route.to}
                    aria-label={route.text}
                    className="flex min-h-11 items-start gap-3 break-words rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                  >
                    <Icon aria-hidden className="h-6 w-6 shrink-0 text-primary" />
                    <span className="min-w-0 break-words">
                      <h3 className="font-semibold">{route.text}</h3>
                      <p className="mt-1 text-sm text-muted">{route.description}</p>
                    </span>
                  </Link>
                </Card>
              </li>
            );
          })}
        </ul>
      </section>
    </>
  );
}
