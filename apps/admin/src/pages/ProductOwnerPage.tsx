import { useCallback, useEffect, useState } from 'react';
import { ClipboardList, Lightbulb, RefreshCw, Sparkles, TrendingUp } from 'lucide-react';
import { getBacklog, suggestImprovements, suggestNext } from '../lib/helios';
import type { BacklogItem, NextSuggestion } from '../lib/helios';
import { Badge, Button, Card, EmptyNote, ErrorNote, PageHeader, Skeleton } from '../components/ui';

const PRIORITY_TONE: Record<number, 'danger' | 'warning' | 'success' | 'neutral'> = {
  1: 'danger',
  2: 'warning',
  3: 'success',
  4: 'neutral',
};

function priorityLabel(p: number | null): string {
  return { 0: 'None', 1: 'Urgent', 2: 'High', 3: 'Medium', 4: 'Low' }[p ?? 0] ?? '?';
}

export default function ProductOwnerPage() {
  const [backlog, setBacklog] = useState<BacklogItem[]>([]);
  const [recommendation, setRecommendation] = useState('');
  const [picks, setPicks] = useState<NextSuggestion[]>([]);
  const [improvements, setImprovements] = useState('');
  const [loadingBacklog, setLoadingBacklog] = useState(false);
  const [loadingNext, setLoadingNext] = useState(false);
  const [loadingImprovements, setLoadingImprovements] = useState(false);
  const [error, setError] = useState(false);

  const refreshBacklog = useCallback(async () => {
    setLoadingBacklog(true);
    setError(false);
    try {
      setBacklog(await getBacklog());
    } catch {
      setError(true);
    } finally {
      setLoadingBacklog(false);
    }
  }, []);

  useEffect(() => {
    void refreshBacklog();
  }, [refreshBacklog]);

  const onSuggestNext = async () => {
    setLoadingNext(true);
    setError(false);
    try {
      const r = await suggestNext();
      setRecommendation(r.recommendation);
      setPicks(r.backlog ?? []);
    } catch {
      setError(true);
    } finally {
      setLoadingNext(false);
    }
  };

  const onSuggestImprovements = async () => {
    setLoadingImprovements(true);
    setError(false);
    try {
      setImprovements((await suggestImprovements()).improvements);
    } catch {
      setError(true);
    } finally {
      setLoadingImprovements(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        title="Product Owner"
        description="AI-driven product owner — suggests what to build next and what to improve."
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={() => void refreshBacklog()}
            disabled={loadingBacklog}
          >
            <RefreshCw aria-hidden className="h-3.5 w-3.5" />
            Refresh
          </Button>
        }
      />

      {error && <ErrorNote>Could not reach the product-owner backend.</ErrorNote>}

      <div className="flex flex-wrap gap-2">
        <Button variant="primary" onClick={() => void onSuggestNext()} disabled={loadingNext}>
          <Sparkles aria-hidden className="h-4 w-4" />
          {loadingNext ? 'Thinking…' : 'Suggest next story'}
        </Button>
        <Button
          variant="outline"
          onClick={() => void onSuggestImprovements()}
          disabled={loadingImprovements}
        >
          <Lightbulb aria-hidden className="h-4 w-4" />
          {loadingImprovements ? 'Thinking…' : 'Propose improvements'}
        </Button>
      </div>

      {(recommendation || loadingNext) && (
        <Card className="mt-6">
          <h3 className="flex items-center gap-2 text-sm font-semibold">
            <TrendingUp aria-hidden className="h-4 w-4 text-primary" />
            What&apos;s next
          </h3>
          {loadingNext ? (
            <Skeleton rows={2} />
          ) : (
            <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-foreground">
              {recommendation}
            </p>
          )}
          {picks.length > 0 && (
            <ul className="mt-4 space-y-2">
              {picks.map((p) => (
                <li
                  key={p.identifier}
                  className="flex items-center justify-between rounded border border-border bg-surface-muted px-3 py-2"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-foreground">
                      {p.identifier} — {p.title}
                    </p>
                    {p.epic && <p className="text-[11px] text-muted">epic {p.epic}</p>}
                  </div>
                  <Badge tone={PRIORITY_TONE[p.priority ?? 4] ?? 'neutral'}>
                    {priorityLabel(p.priority)}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}

      {(improvements || loadingImprovements) && (
        <Card className="mt-6">
          <h3 className="flex items-center gap-2 text-sm font-semibold">
            <Lightbulb aria-hidden className="h-4 w-4 text-accent" />
            Proposed improvements
          </h3>
          {loadingImprovements ? (
            <Skeleton rows={3} />
          ) : (
            <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-foreground">
              {improvements}
            </p>
          )}
        </Card>
      )}

      <section className="mt-8">
        <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-muted">
          <ClipboardList aria-hidden className="h-4 w-4" />
          Backlog ({backlog.length})
        </h3>
        {loadingBacklog ? (
          <Skeleton rows={6} />
        ) : backlog.length === 0 ? (
          <EmptyNote>No backlog items.</EmptyNote>
        ) : (
          <ul className="space-y-1">
            {backlog.map((item) => (
              <li
                key={item.identifier}
                className="flex items-center justify-between rounded border border-border bg-surface px-3 py-2"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-foreground">
                    {item.identifier} — {item.title}
                  </p>
                  {item.state && <p className="text-[11px] text-muted">{item.state}</p>}
                </div>
                {item.priority !== null && (
                  <Badge tone={PRIORITY_TONE[item.priority] ?? 'neutral'}>
                    {priorityLabel(item.priority)}
                  </Badge>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
