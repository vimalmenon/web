import { useEffect, useState } from 'react';
import { Badge, Card, EmptyNote, ErrorNote, PageHeader, PONav, Skeleton } from '../components/ui';
import { pctOf, toFeatureProgress } from '../lib/featureProgress';
import { getStoryFeaturesRollup } from '../lib/helios';
import type { StoryFeaturesRollup } from '../lib/helios';

function progressTone(pct: number): string {
  if (pct === 100) return 'bg-success';
  if (pct >= 50) return 'bg-primary';
  if (pct > 0) return 'bg-warning';
  return 'bg-surface-muted';
}

export default function PoOverviewPage() {
  const [rollup, setRollup] = useState<StoryFeaturesRollup | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;

    getStoryFeaturesRollup()
      .then((result) => {
        if (active) setRollup(result);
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

  const renderCard = ({
    feature,
    done,
    total,
    pct,
  }: ReturnType<typeof toFeatureProgress>[number]) => (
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
        <div className={`h-full rounded-full ${progressTone(pct)}`} style={{ width: `${pct}%` }} />
      </div>
    </Card>
  );

  return (
    <div className="mx-auto w-full">
      <PONav />
      <PageHeader title="Overview" description="What's shipped per product area." />

      {loading ? (
        <Card className="mt-6">
          <Skeleton rows={6} />
        </Card>
      ) : error ? (
        <ErrorNote>Could not load the rollup.</ErrorNote>
      ) : rollup?.total_stories === 0 ? (
        <EmptyNote>No backlog items.</EmptyNote>
      ) : rollup ? (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {toFeatureProgress(rollup.features).map(renderCard)}
          </div>
          {rollup.unclassified.total > 0 && (
            <section className="mt-6">
              <h2 className="mb-3 text-sm font-semibold text-foreground">Unclassified</h2>
              {renderCard({
                ...rollup.unclassified,
                pct: pctOf(rollup.unclassified.done, rollup.unclassified.total),
              })}
            </section>
          )}
        </>
      ) : null}
    </div>
  );
}
