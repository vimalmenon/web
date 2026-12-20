import { ChevronRight } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Badge,
  Button,
  Card,
  EmptyNote,
  ErrorNote,
  PageHeader,
  Skeleton,
  StoriesNav,
  StoryRow,
} from '../components/ui';
import { unwrapListResponse } from '../lib/api';
import { selectMainEpics, type Epic } from '../lib/epics';
import { getBacklog } from '../lib/helios';
import type { BacklogItem } from '../lib/helios';
import { STATE_TONE } from '../lib/po';

const linkClass = 'inline-flex min-h-11 items-center text-primary underline';

function storyOrder(a: BacklogItem, b: BacklogItem): number {
  const aPriority = typeof a.priority === 'number' ? a.priority : 99;
  const bPriority = typeof b.priority === 'number' ? b.priority : 99;
  return aPriority - bPriority || a.identifier.localeCompare(b.identifier);
}

export default function Epics() {
  const [items, setItems] = useState<BacklogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const refresh = () => setAttempt((previous) => previous + 1);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(false);
    void getBacklog()
      .then((result) => {
        if (!active) return;
        const raw: unknown = result;
        const list = Array.isArray(raw)
          ? (raw as BacklogItem[])
          : unwrapListResponse<BacklogItem>(raw);
        setItems(list);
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
  }, [attempt]);

  const parentIds = new Set(
    items.map((item) => item.parent).filter((parent): parent is string => Boolean(parent))
  );
  const mainEpics = selectMainEpics(items as unknown as Epic[])
    .map((epic) => items.find((item) => item.identifier === epic.identifier))
    .filter((epic): epic is BacklogItem => Boolean(epic))
    .filter((epic) => parentIds.has(epic.identifier))
    .sort((a, b) => a.identifier.localeCompare(b.identifier))
    .map((epic) => ({
      epic,
      children: items.filter((item) => item.parent === epic.identifier).sort(storyOrder),
    }));

  const toggle = (identifier: string) =>
    setExpanded((previous) => ({ ...previous, [identifier]: !previous[identifier] }));

  return (
    <>
      <StoriesNav />
      <PageHeader
        title="Epics & main stories"
        description="Main stories with their sub-stories and completion status."
        actions={
          <Button className="min-h-11!" aria-busy={loading} disabled={loading} onClick={refresh}>
            Refresh
          </Button>
        }
      />
      {error ? (
        <ErrorNote onRetry={refresh}>Could not load main stories.</ErrorNote>
      ) : loading && mainEpics.length === 0 ? (
        <Card>
          <Skeleton />
        </Card>
      ) : mainEpics.length === 0 ? (
        <EmptyNote>
          No main stories with sub-stories yet. Group sub-stories under a main story from Create
          Story or Backlog intake.
        </EmptyNote>
      ) : (
        <ul className="min-w-0 space-y-3">
          {mainEpics.map(({ epic, children }) => {
            const isOpen = Boolean(expanded[epic.identifier]);
            const regionId = `epic-region-${epic.identifier.replace(/[^a-zA-Z0-9_-]/g, '-')}`;
            return (
              <Card as="li" key={epic.identifier} className="min-w-0 space-y-2">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={regionId}
                  onClick={() => toggle(epic.identifier)}
                  className="flex min-h-11 w-full min-w-0 items-center justify-between gap-2 rounded-md border border-border bg-surface px-3 py-2 text-left text-foreground transition-colors hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  <span className="min-w-0 flex-1 break-words wrap-anywhere text-left font-semibold">
                    {epic.identifier}: {epic.title}
                  </span>
                  <span className="flex shrink-0 items-center gap-2">
                    <Badge tone={STATE_TONE[epic.state ?? ''] ?? 'neutral'} size="md">
                      {epic.state ?? 'No state'}
                    </Badge>
                    <ChevronRight
                      aria-hidden="true"
                      className={`h-4 w-4 shrink-0 transition-transform ${isOpen ? 'rotate-90' : ''}`}
                    />
                  </span>
                </button>
                <p className="text-sm text-muted">
                  {children.length} sub-{children.length === 1 ? 'story' : 'stories'}
                </p>
                {isOpen && (
                  <div id={regionId} className="min-w-0 border-t border-border pt-2">
                    <ul className="ml-4 min-w-0 space-y-2 border-l border-border pl-3 sm:ml-6">
                      {children.map((child) => (
                        <li key={child.identifier} className="min-w-0 break-words">
                          <StoryRow
                            identifier={child.identifier}
                            title={child.title}
                            description={child.description}
                            state={child.state}
                            priority={child.priority}
                            labels={child.labels ?? []}
                            createdAt={child.created_at}
                            startedAt={child.started_at}
                            completedAt={child.completed_at}
                            groomingStartedAt={child.grooming_started_at}
                            groomingCompletedAt={child.grooming_completed_at}
                            right={
                              <Link
                                to={`/stories/${encodeURIComponent(child.identifier)}`}
                                className={linkClass}
                              >
                                View
                              </Link>
                            }
                          />
                        </li>
                      ))}
                    </ul>
                    <Link to="/stories/backlog" className={`${linkClass} mt-2`}>
                      Manage in Backlog
                    </Link>
                  </div>
                )}
              </Card>
            );
          })}
        </ul>
      )}
    </>
  );
}
