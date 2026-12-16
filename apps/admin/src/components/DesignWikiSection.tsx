import { useCallback, useEffect, useState } from 'react';
import { History, Palette, Play, RefreshCw, Sparkles } from 'lucide-react';
import { Badge, Button, Card, EmptyNote, ErrorNote, Skeleton, type Tone } from './ui';
import { getDesignReviewHistory, listDesignReviews, runDesignerReview } from '../lib/helios';
import type { DesignReview, DesignReviewVersion } from '../lib/helios';

const STATUS_TONES: Record<string, Tone> = {
  proposed: 'warning',
  accepted: 'success',
  approved: 'success',
  rejected: 'danger',
};

export default function DesignWikiSection() {
  const [reviews, setReviews] = useState<DesignReview[] | null>(null);
  const [loadingReviews, setLoadingReviews] = useState(true);
  const [listError, setListError] = useState(false);
  const [running, setRunning] = useState(false);
  const [runMessage, setRunMessage] = useState<string | null>(null);
  const [runError, setRunError] = useState(false);
  const [runErrors, setRunErrors] = useState<string[]>([]);
  const [histories, setHistories] = useState<Record<string, DesignReviewVersion[]>>({});
  const [historyLoading, setHistoryLoading] = useState<string | null>(null);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  const loadReviews = useCallback(async () => {
    setLoadingReviews(true);
    setListError(false);
    try {
      setReviews(await listDesignReviews());
    } catch {
      setListError(true);
    } finally {
      setLoadingReviews(false);
    }
  }, []);

  useEffect(() => {
    void loadReviews();
  }, [loadReviews]);

  const runAgent = async () => {
    setRunning(true);
    setRunError(false);
    setRunMessage(null);
    setRunErrors([]);
    try {
      const result = await runDesignerReview({ limit: 5 });
      setRunMessage(
        `Reviewed ${result.reviewed} screenshot${result.reviewed === 1 ? '' : 's'}: ${result.created} created, ${result.updated} updated, ${result.skipped} skipped, ${result.failed} failed.`
      );
      setRunErrors(result.errors ?? []);
      await loadReviews();
    } catch {
      setRunError(true);
    } finally {
      setRunning(false);
    }
  };

  const loadHistory = async (reviewId: string, force = false) => {
    if (expanded[reviewId] && !force) {
      setExpanded((current) => ({ ...current, [reviewId]: false }));
      return;
    }

    setExpanded((current) => ({ ...current, [reviewId]: true }));
    if (!force && histories[reviewId]) return;

    setHistoryLoading(reviewId);
    setHistoryError(null);
    try {
      const versions = await getDesignReviewHistory(reviewId);
      setHistories((current) => ({ ...current, [reviewId]: versions }));
    } catch {
      setHistoryError(reviewId);
    } finally {
      setHistoryLoading(null);
    }
  };

  return (
    <section className="mt-8" aria-labelledby="designer-agent-heading">
      <div className="flex items-start gap-2">
        <Palette aria-hidden className="mt-1 h-5 w-5 shrink-0 text-primary" />
        <div className="min-w-0">
          <h2 id="designer-agent-heading" className="text-lg font-semibold sm:text-xl">
            Designer agent
          </h2>
          <p className="text-sm text-muted">
            Reviews the Argus screenshot library and records versioned UI/UX suggestions with
            rationale in the design wiki.
          </p>
        </div>
      </div>

      <Card className="mt-3 min-w-0">
        <div className="flex items-start gap-2">
          <Sparkles aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
          <p className="min-w-0 break-words text-sm text-foreground">
            The Designer agent checks the design-standards wiki, recommends standardized shared
            components, and preserves versioned rationale for each review.
          </p>
        </div>
        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <Button
            variant="primary"
            disabled={running}
            aria-busy={running}
            className="min-h-11 w-full justify-center sm:w-auto"
            onClick={() => void runAgent()}
          >
            <Play aria-hidden className="h-3.5 w-3.5" />
            {running ? 'Running Designer review…' : 'Run Designer review'}
          </Button>
        </div>
        {runMessage && (
          <p role="status" className="mt-2 break-words text-sm text-foreground">
            {runMessage}
          </p>
        )}
        {runMessage && runErrors.length > 0 && (
          <ul className="mt-1 space-y-1 text-sm text-danger">
            {runErrors.map((error, index) => (
              <li key={`${error}-${index}`} className="break-words">
                {error}
              </li>
            ))}
          </ul>
        )}
        {runError && (
          <div className="mt-2">
            <ErrorNote>Could not run the Designer review.</ErrorNote>
          </div>
        )}
      </Card>

      <div className="mt-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <h3 className="text-lg font-semibold">Design wiki</h3>
          {reviews !== null && (
            <div className="flex flex-wrap items-center gap-2">
              <Badge size="md">
                {reviews.length} review{reviews.length === 1 ? '' : 's'}
              </Badge>
              <Button
                variant="outline"
                size="sm"
                onClick={() => void loadReviews()}
                aria-label="Refresh design reviews"
                className="w-full sm:w-auto"
              >
                <RefreshCw aria-hidden className="h-3.5 w-3.5" />
                Refresh
              </Button>
            </div>
          )}
        </div>

        {loadingReviews ? (
          <Card className="mt-3">
            <Skeleton rows={4} />
          </Card>
        ) : listError ? (
          <div className="mt-3">
            <ErrorNote onRetry={() => void loadReviews()}>Could not load design reviews.</ErrorNote>
          </div>
        ) : reviews === null || reviews.length === 0 ? (
          <div className="mt-3">
            <EmptyNote>
              No design reviews yet. Run the Designer agent to review the screenshot library.
            </EmptyNote>
          </div>
        ) : (
          <ul className="mt-3 space-y-3">
            {reviews.map((review) => {
              const isExpanded = Boolean(expanded[review.id]);
              const versions = histories[review.id] ?? review.versions ?? [];

              return (
                <li key={review.id}>
                  <Card as="article" className="min-w-0">
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0">
                        <h4 className="break-words text-base font-semibold">{review.title}</h4>
                        <p className="break-all text-xs text-muted">{review.target || review.id}</p>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        <Badge size="md" tone={STATUS_TONES[review.status] ?? 'neutral'}>
                          {review.status}
                        </Badge>
                        <Badge size="md" tone="primary">
                          v{review.version}
                        </Badge>
                        <Badge size="md">{review.author || 'Designer'}</Badge>
                      </div>
                    </div>

                    <p className="mt-2 break-words text-sm text-foreground">
                      <span className="font-medium">Decision:</span>{' '}
                      {review.decision || 'No decision recorded.'}
                    </p>
                    <pre className="mt-2 max-h-64 overflow-y-auto whitespace-pre-wrap break-words rounded border border-border bg-surface-muted/30 p-2 font-sans text-sm text-foreground">
                      {review.rationale || 'No rationale recorded.'}
                    </pre>

                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        aria-expanded={isExpanded}
                        aria-controls={`design-review-history-${review.id}`}
                        onClick={() => void loadHistory(review.id)}
                        className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-sm font-medium text-foreground hover:bg-surface-muted sm:min-h-0"
                      >
                        <History aria-hidden className="h-3.5 w-3.5" />
                        {isExpanded ? 'Hide version history' : 'Show version history'}
                      </button>
                      <span className="break-words text-xs text-muted">
                        Updated {review.updated_at}
                      </span>
                    </div>

                    {isExpanded && (
                      <div id={`design-review-history-${review.id}`} className="mt-2 space-y-2">
                        {historyLoading === review.id ? (
                          <Skeleton rows={2} />
                        ) : historyError === review.id ? (
                          <ErrorNote onRetry={() => void loadHistory(review.id, true)}>
                            Could not load design review history.
                          </ErrorNote>
                        ) : versions.length === 0 ? (
                          <EmptyNote>No version history recorded.</EmptyNote>
                        ) : (
                          <ol className="space-y-2">
                            {versions.map((version) => (
                              <li
                                key={`${review.id}-${version.version}`}
                                className="min-w-0 rounded border border-border bg-surface p-2"
                              >
                                <div className="flex flex-wrap items-center gap-2">
                                  <Badge size="md" tone="primary">
                                    v{version.version}
                                  </Badge>
                                  <Badge size="md">{version.author || 'Designer'}</Badge>
                                  <time
                                    dateTime={version.created_at}
                                    className="text-xs text-muted"
                                  >
                                    {version.created_at}
                                  </time>
                                </div>
                                <p className="break-words text-sm text-foreground">
                                  {version.decision || '—'}
                                </p>
                                <pre className="whitespace-pre-wrap break-words font-sans text-sm text-foreground">
                                  {version.rationale || 'No rationale recorded.'}
                                </pre>
                              </li>
                            ))}
                          </ol>
                        )}
                      </div>
                    )}
                  </Card>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
