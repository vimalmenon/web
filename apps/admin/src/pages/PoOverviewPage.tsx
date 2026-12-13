import { useCallback, useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import {
  Badge,
  Button,
  Card,
  EmptyNote,
  ErrorNote,
  PageHeader,
  PONav,
  Skeleton,
} from '../components/ui';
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
  const navigate = useNavigate();
  const [rollup, setRollup] = useState<StoryFeaturesRollup | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      setRollup(await getStoryFeaturesRollup());
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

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

  const featureProgress = rollup
    ? toFeatureProgress(rollup.features).filter((f) => f.total > 0)
    : [];

  return (
    <div className="mx-auto w-full">
      <PONav />
      <PageHeader
        title="Overview"
        description="What's shipped per product area."
        actions={
          <Button
            variant="primary"
            className="w-full sm:w-auto"
            onClick={() => navigate('/product-owner/create')}
          >
            <Plus aria-hidden className="h-4 w-4" />
            New story
          </Button>
        }
      />

      {loading ? (
        <Card className="mt-6">
          <Skeleton rows={6} />
        </Card>
      ) : error ? (
        <ErrorNote onRetry={() => void refresh()}>Could not load the rollup.</ErrorNote>
      ) : rollup?.total_stories === 0 ? (
        <EmptyNote>No backlog items.</EmptyNote>
      ) : rollup ? (
        <>
          {featureProgress.length > 0 ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {featureProgress.map(renderCard)}
            </div>
          ) : (
            <EmptyNote>No features yet.</EmptyNote>
          )}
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
