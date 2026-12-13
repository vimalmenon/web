import { useEffect, useState } from 'react';
import { Badge, Card, EmptyNote, ErrorNote, PageHeader, PONav, Skeleton } from '../components/ui';
import { featureProgress } from '../lib/featureProgress';
import { getBacklog } from '../lib/helios';
import type { BacklogItem } from '../lib/helios';

function progressTone(pct: number): string {
  if (pct === 100) return 'bg-success';
  if (pct >= 50) return 'bg-primary';
  if (pct > 0) return 'bg-warning';
  return 'bg-surface-muted';
}

export default function PoOverviewPage() {
  const [backlog, setBacklog] = useState<BacklogItem[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;

    getBacklog()
      .then((items) => {
        if (active) setBacklog(items);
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
  }, []);

  const progress = backlog ? featureProgress(backlog) : [];

  return (
    <div className="mx-auto w-full">
      <PONav />
      <PageHeader title="Overview" description="What's shipped per product area." />

      {loading ? (
        <Card className="mt-6">
          <Skeleton rows={6} />
        </Card>
      ) : error ? (
        <ErrorNote>Could not load the backlog.</ErrorNote>
      ) : backlog?.length === 0 ? (
        <EmptyNote>No backlog items.</EmptyNote>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {progress.map(({ feature, done, total, pct }) => (
            <Card key={feature}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <h3 className="break-words text-sm font-semibold text-foreground">{feature}</h3>
                <Badge>{`${pct}%`}</Badge>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted">
                <span>
                  {done} of {total} complete
                </span>
                <span className="font-medium">{pct}%</span>
              </div>

              <div
                role="progressbar"
                aria-label={`${feature} completion`}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={pct}
                className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-surface-muted"
              >
                <div
                  className={`h-full rounded-full ${progressTone(pct)}`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
