import { useCallback, useEffect, useState } from 'react';
import { ClipboardList, Lightbulb, RefreshCw, Sparkles, TrendingUp } from 'lucide-react';
import { createStory, getBacklog, suggestImprovements, suggestNext } from '../lib/helios';
import type { BacklogItem, ImprovementItem, NextSuggestion } from '../lib/helios';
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

const DONE_STATES = new Set(['Done', 'Canceled', 'Archived', 'Duplicate']);

export default function ProductOwnerPage() {
  const [backlog, setBacklog] = useState<BacklogItem[]>([]);
  const [recommendation, setRecommendation] = useState('');
  const [picks, setPicks] = useState<NextSuggestion[]>([]);
  const [improvements, setImprovements] = useState<ImprovementItem[]>([]);
  const [approved, setApproved] = useState<Record<string, string>>({});
  const [creating, setCreating] = useState<string | null>(null);
  const [loadingBacklog, setLoadingBacklog] = useState(false);
  const [loadingNext, setLoadingNext] = useState(false);
  const [loadingImprovements, setLoadingImprovements] = useState(false);
  const [error, setError] = useState(false);
  const [backlogFilter, setBacklogFilter] = useState<'all' | 'active' | 'done'>('active');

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

  const onApprove = async (item: ImprovementItem) => {
    setCreating(item.title);
    setError(false);
    try {
      const created = await createStory(item.title, item.description, item.priority ?? undefined);
      setApproved((prev) => ({ ...prev, [item.title]: created.identifier }));
    } catch {
      setError(true);
    } finally {
      setCreating(null);
    }
  };

  const filteredBacklog = backlog.filter((item) => {
    const done = DONE_STATES.has(item.state ?? '');
    if (backlogFilter === 'active') return !done;
    if (backlogFilter === 'done') return done;
    return true;
  });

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

      {(improvements.length > 0 || loadingImprovements) && (
        <Card className="mt-6">
          <h3 className="flex items-center gap-2 text-sm font-semibold">
            <Lightbulb aria-hidden className="h-4 w-4 text-accent" />
            Proposed improvements
          </h3>
          {loadingImprovements ? (
            <Skeleton rows={3} />
          ) : (
            <ul className="mt-3 space-y-2">
              {improvements.map((item) => {
                const created = approved[item.title];
                return (
                  <li
                    key={item.title}
                    className="rounded border border-border bg-surface-muted p-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-foreground">{item.title}</p>
                        {item.description && (
                          <p className="mt-0.5 text-xs text-muted">{item.description}</p>
                        )}
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        {item.priority !== null && (
                          <Badge tone={PRIORITY_TONE[item.priority] ?? 'neutral'}>
                            {priorityLabel(item.priority)}
                          </Badge>
                        )}
                        {created ? (
                          <Badge tone="success">{created}</Badge>
                        ) : (
                          <Button
                            variant="primary"
                            size="sm"
                            onClick={() => void onApprove(item)}
                            disabled={creating === item.title}
                          >
                            {creating === item.title ? 'Creating…' : 'Approve'}
                          </Button>
                        )}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      )}

      <section className="mt-8">
        <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-muted">
          <ClipboardList aria-hidden className="h-4 w-4" />
          Backlog
        </h3>

        <div className="mb-3 flex flex-wrap items-center gap-3">
          <div className="flex gap-1 rounded-card border border-border bg-surface p-1">
            <button
              type="button"
              onClick={() => setBacklogFilter('active')}
              className={`rounded px-3 py-1.5 text-sm font-medium transition-colors ${
                backlogFilter === 'active'
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted hover:text-foreground'
              }`}
            >
              Active
            </button>
            <button
              type="button"
              onClick={() => setBacklogFilter('all')}
              className={`rounded px-3 py-1.5 text-sm font-medium transition-colors ${
                backlogFilter === 'all'
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted hover:text-foreground'
              }`}
            >
              All
            </button>
            <button
              type="button"
              onClick={() => setBacklogFilter('done')}
              className={`rounded px-3 py-1.5 text-sm font-medium transition-colors ${
                backlogFilter === 'done'
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted hover:text-foreground'
              }`}
            >
              Done
            </button>
          </div>
          <span className="text-xs text-muted">
            {filteredBacklog.length} of {backlog.length}
          </span>
        </div>

        {loadingBacklog ? (
          <Skeleton rows={6} />
        ) : filteredBacklog.length === 0 ? (
          <EmptyNote>No backlog items.</EmptyNote>
        ) : (
          <ul className="space-y-1">
            {filteredBacklog.map((item) => (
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
