import { useCallback, useEffect, useRef, useState } from 'react';
import {
  createStoryFromUxSuggestion,
  getCaptureStatus,
  getUxSuggestions,
  type CaptureSourceStatus,
  type UxSuggestion,
} from '../lib/helios';
import { Badge, Button, Card, EmptyNote, ErrorNote, Skeleton } from './ui';

type LoadState<T> = { status: 'loading' } | { status: 'error' } | { status: 'ready'; items: T[] };

function formatTimestamp(value: string | null) {
  if (!value) return 'Never';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
}

function countLabel(count: number, noun: string) {
  return `${count} ${noun}${count === 1 ? '' : 's'}`;
}

function captureBadge(status: string) {
  switch (status) {
    case 'ok':
      return { label: 'OK', tone: 'success' } as const;
    case 'warning':
      return { label: 'Attention', tone: 'warning' } as const;
    case 'failed':
      return { label: 'Failed', tone: 'danger' } as const;
    default:
      return { label: 'Not run', tone: 'neutral' } as const;
  }
}

const priorityBadges = [
  { label: 'Urgent', tone: 'danger' },
  { label: 'High', tone: 'warning' },
  { label: 'Medium', tone: 'info' },
] as const;

function CaptureRow({ source }: { source: CaptureSourceStatus }) {
  const { label, tone } = captureBadge(source.status);
  return (
    <Card as="li" className="min-w-0 p-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h4 className="min-w-0 break-words text-sm font-semibold text-foreground">
          {source.source}
        </h4>
        <Badge size="md" tone={tone}>
          {label} · {countLabel(source.items_captured, 'item')}
        </Badge>
      </div>
      <dl className="mt-2 grid grid-cols-1 gap-x-4 gap-y-1 text-sm sm:grid-cols-2">
        <div className="min-w-0">
          <dt className="text-muted">Last run</dt>
          <dd className="break-words">{formatTimestamp(source.last_run)}</dd>
        </div>
        <div className="min-w-0">
          <dt className="text-muted">Last success</dt>
          <dd className="break-words">{formatTimestamp(source.last_success)}</dd>
        </div>
        <div>
          <dt className="text-muted">Items captured</dt>
          <dd>{source.items_captured}</dd>
        </div>
        <div>
          <dt className="text-muted">Failures</dt>
          <dd className={source.failures > 0 ? 'font-medium text-danger' : undefined}>
            {source.failures}
          </dd>
        </div>
      </dl>
    </Card>
  );
}

export default function CaptureStatusPanel() {
  const [capture, setCapture] = useState<LoadState<CaptureSourceStatus>>({ status: 'loading' });
  const [suggestions, setSuggestions] = useState<LoadState<UxSuggestion>>({ status: 'loading' });
  const [creatingId, setCreatingId] = useState<string | null>(null);
  const [createErrors, setCreateErrors] = useState(new Map<string, string>());
  const [lastCreated, setLastCreated] = useState<string | null>(null);
  const createInFlight = useRef(false);
  const created = useRef(new Map<string, string>());

  const loadCapture = useCallback(async () => {
    setCapture({ status: 'loading' });
    try {
      setCapture({ status: 'ready', items: await getCaptureStatus() });
    } catch {
      setCapture({ status: 'error' });
    }
  }, []);

  const loadSuggestions = useCallback(async () => {
    setSuggestions({ status: 'loading' });
    try {
      setSuggestions({ status: 'ready', items: await getUxSuggestions() });
    } catch {
      setSuggestions({ status: 'error' });
    }
  }, []);

  useEffect(() => {
    void loadCapture();
    void loadSuggestions();
  }, [loadCapture, loadSuggestions]);

  async function handleCreate({ id }: UxSuggestion) {
    if (createInFlight.current || created.current.has(id)) return;
    createInFlight.current = true;
    setCreatingId(id);
    setCreateErrors((errors) => {
      const next = new Map(errors);
      next.delete(id);
      return next;
    });

    try {
      const { identifier } = await createStoryFromUxSuggestion(id);
      created.current.set(id, identifier);
      setSuggestions((state) =>
        state.status === 'ready'
          ? { status: 'ready', items: state.items.filter((item) => item.id !== id) }
          : state
      );
      setLastCreated(identifier);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'request failed';
      setCreateErrors((errors) => new Map(errors).set(id, message));
    } finally {
      createInFlight.current = false;
      setCreatingId(null);
    }
  }

  const visibleSuggestions = suggestions.status === 'ready' ? suggestions.items.slice(0, 5) : [];

  return (
    <section aria-labelledby="po-capture-suggestions-heading" className="mt-6">
      <h2 id="po-capture-suggestions-heading" className="mb-3 text-xl font-semibold sm:text-2xl">
        Capture &amp; suggestions
      </h2>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <section aria-labelledby="capture-status-heading" className="min-w-0">
          <Card className="min-w-0">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3
                id="capture-status-heading"
                className="min-w-0 break-words text-lg font-semibold sm:text-xl"
              >
                Capture status
              </h3>
              {capture.status === 'ready' && (
                <Badge size="md">{countLabel(capture.items.length, 'source')}</Badge>
              )}
            </div>
            {capture.status === 'loading' ? (
              <Skeleton rows={3} />
            ) : capture.status === 'error' ? (
              <ErrorNote onRetry={() => void loadCapture()}>
                Could not load capture status.
              </ErrorNote>
            ) : capture.items.length === 0 ? (
              <EmptyNote>No capture sources configured.</EmptyNote>
            ) : (
              <div aria-live="polite">
                <ul className="mt-3 space-y-3">
                  {capture.items.map((source) => (
                    <CaptureRow key={source.source} source={source} />
                  ))}
                </ul>
              </div>
            )}
          </Card>
        </section>

        <section aria-labelledby="ux-suggestions-heading" className="min-w-0">
          <Card className="min-w-0">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3
                id="ux-suggestions-heading"
                className="min-w-0 break-words text-lg font-semibold sm:text-xl"
              >
                Pending UX suggestions
              </h3>
              {suggestions.status === 'ready' && (
                <Badge size="md">{countLabel(visibleSuggestions.length, 'suggestion')}</Badge>
              )}
            </div>
            <div aria-live="polite">
              {lastCreated && (
                <p role="status" className="mt-3 break-words text-sm text-success-dark">
                  Created story {lastCreated}.
                </p>
              )}
              {suggestions.status === 'loading' ? (
                <Skeleton rows={3} />
              ) : suggestions.status === 'error' ? (
                <ErrorNote onRetry={() => void loadSuggestions()}>
                  Could not load UX suggestions.
                </ErrorNote>
              ) : visibleSuggestions.length === 0 ? (
                <EmptyNote>No pending suggestions.</EmptyNote>
              ) : (
                <ul className="mt-3 space-y-3">
                  {visibleSuggestions.map((s) => {
                    const priority = priorityBadges[s.priority - 1] ?? {
                      label: 'Low',
                      tone: 'neutral',
                    };
                    const isCreating = creatingId === s.id;
                    const error = createErrors.get(s.id);
                    return (
                      <Card as="li" key={s.id} className="min-w-0 p-3">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <h4 className="min-w-0 break-words text-sm font-semibold text-foreground">
                            {s.title}
                          </h4>
                          <Badge size="md" tone={priority.tone}>
                            {priority.label}
                          </Badge>
                        </div>
                        {s.description && (
                          <p className="mt-1 break-words text-sm text-muted">{s.description}</p>
                        )}
                        <p className="mt-1 break-words text-sm text-muted">Source: {s.source}</p>
                        {error !== undefined && (
                          <ErrorNote>Could not create story: {error}</ErrorNote>
                        )}
                        <Button
                          variant="primary"
                          className="mt-2 w-full min-h-11 sm:w-auto"
                          aria-label={`Create story from suggestion: ${s.title}`}
                          disabled={isCreating}
                          aria-busy={isCreating || undefined}
                          onClick={() => void handleCreate(s)}
                        >
                          {isCreating ? 'Creating…' : 'Create story'}
                        </Button>
                      </Card>
                    );
                  })}
                </ul>
              )}
            </div>
          </Card>
        </section>
      </div>
    </section>
  );
}
