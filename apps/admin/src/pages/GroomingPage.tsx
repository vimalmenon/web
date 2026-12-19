import { useEffect, useState } from 'react';
import { ErrorNote, EmptyNote, PageHeader, Skeleton, StoriesNav } from '../components/ui';
import { getGroomingStatus, type GroomingStatusSummary } from '../lib/helios';

export default function GroomingPage() {
  const [status, setStatus] = useState<GroomingStatusSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    getGroomingStatus()
      .then((summary) => {
        if (cancelled) return;
        setStatus(summary);
        setError(false);
      })
      .catch(() => {
        if (cancelled) return;
        setStatus(null);
        setError(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="mx-auto w-full max-w-full">
      <StoriesNav />
      <PageHeader
        title="Grooming"
        description="Stories awaiting grooming before they are ready for planning."
      />
      {loading ? (
        <div className="mb-3">
          <Skeleton rows={2} label="Loading latest grooming pass summary" />
        </div>
      ) : status ? (
        <section
          aria-label="Latest grooming pass summary"
          className="mb-3 rounded-card border border-border bg-surface p-3"
        >
          <h2 className="mb-2 text-sm font-semibold text-foreground">Latest grooming pass</h2>
          <dl className="grid gap-2 sm:grid-cols-3">
            <div>
              <dt className="text-xs text-muted">Promoted</dt>
              <dd className="text-lg font-semibold text-foreground">{status.promoted}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Flagged</dt>
              <dd className="text-lg font-semibold text-foreground">{status.flagged}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Split</dt>
              <dd className="text-lg font-semibold text-foreground">{status.split}</dd>
            </div>
          </dl>
        </section>
      ) : (
        <>
          <ErrorNote>
            Grooming pass summary unavailable
            {error ? ' (status endpoint error)' : ' (no pass reported yet)'}.
          </ErrorNote>
          <p className="mb-3 text-sm text-muted">
            Follow-up: check the hestia grooming status endpoint and rerun the grooming pass to
            populate promoted, flagged, and split counts.
          </p>
        </>
      )}
      <EmptyNote>No stories awaiting grooming right now.</EmptyNote>
    </div>
  );
}
