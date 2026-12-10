import { useCallback, useEffect, useState } from 'react';
import { ClipboardList, RefreshCw, Wand2 } from 'lucide-react';
import {
  archiveStory,
  cancelStory,
  deleteStory,
  enhanceStory,
  getBacklog,
  getStorySpecs,
  pickStory,
  setStorySpecs,
  updatePriority,
} from '../lib/helios';
import type { BacklogItem } from '../lib/helios';
import {
  Button,
  ClearableInput,
  EmptyNote,
  ErrorNote,
  PageHeader,
  PONav,
  Skeleton,
  StoryRow,
} from '../components/ui';
import { DONE_STATES } from '../lib/po';

const PRIORITY_FILTERS: { value: 'all' | number; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 1, label: 'Urgent' },
  { value: 2, label: 'High' },
  { value: 3, label: 'Medium' },
  { value: 4, label: 'Low' },
];

const VIEW_OPTIONS = [
  { value: 'list', label: 'List' },
  { value: 'board', label: 'Board' },
  { value: 'grouped', label: 'Grooming' },
] as const;

export default function BacklogPage() {
  const [backlog, setBacklog] = useState<BacklogItem[]>([]);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [enhanceInput, setEnhanceInput] = useState('');
  const [enhancing, setEnhancing] = useState<string | null>(null);
  const [retiring, setRetiring] = useState<string | null>(null);
  const [loadingBacklog, setLoadingBacklog] = useState(false);
  const [backlogFilter, setBacklogFilter] = useState<
    'all' | 'active' | 'todo' | 'inprogress' | 'done'
  >('active');
  const [updatingPriority, setUpdatingPriority] = useState<string | null>(null);
  const [priorityFilter, setPriorityFilter] = useState<'all' | number>('all');
  const [view, setView] = useState<'list' | 'board' | 'grouped'>('list');
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [error, setError] = useState(false);
  const [specDraft, setSpecDraft] = useState<{
    acceptance_criteria: string;
    test_notes: string;
  }>({ acceptance_criteria: '', test_notes: '' });
  const [loadingSpecs, setLoadingSpecs] = useState(false);
  const [savingSpecs, setSavingSpecs] = useState(false);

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

  useEffect(() => {
    if (expandedId === null) return;

    let cancelled = false;
    setLoadingSpecs(true);

    void getStorySpecs(expandedId)
      .then((storySpecs) => {
        if (cancelled) return;
        setSpecDraft({
          acceptance_criteria: storySpecs.acceptance_criteria,
          test_notes: storySpecs.test_notes,
        });
      })
      .catch(() => {
        if (!cancelled) setError(true);
      })
      .finally(() => {
        if (!cancelled) setLoadingSpecs(false);
      });

    return () => {
      cancelled = true;
    };
  }, [expandedId]);

  const onEnhance = async (identifier: string) => {
    const instruction = enhanceInput.trim();
    if (!instruction) return;
    setEnhancing(identifier);
    setError(false);
    try {
      await enhanceStory(identifier, instruction);
      setEnhanceInput('');
      setExpandedId(null);
      await refreshBacklog();
    } catch {
      setError(true);
    } finally {
      setEnhancing(null);
    }
  };

  const onCancelStory = async (identifier: string) => {
    setRetiring(identifier);
    setError(false);
    try {
      await cancelStory(identifier);
      setExpandedId(null);
      await refreshBacklog();
    } catch {
      setError(true);
    } finally {
      setRetiring(null);
    }
  };

  const onDeleteStory = async (identifier: string) => {
    setRetiring(identifier);
    setError(false);
    try {
      await deleteStory(identifier);
      setExpandedId(null);
      await refreshBacklog();
    } catch {
      setError(true);
    } finally {
      setRetiring(null);
    }
  };

  const onArchiveStory = async (identifier: string) => {
    setRetiring(identifier);
    setError(false);
    try {
      await archiveStory(identifier);
      setExpandedId(null);
      await refreshBacklog();
    } catch {
      setError(true);
    } finally {
      setRetiring(null);
    }
  };

  const onPickStory = async (identifier: string) => {
    setRetiring(identifier);
    setError(false);
    try {
      await pickStory(identifier);
      setExpandedId(null);
      await refreshBacklog();
    } catch {
      setError(true);
    } finally {
      setRetiring(null);
    }
  };

  const onPriorityChange = async (identifier: string, priority: number) => {
    setUpdatingPriority(identifier);
    setError(false);
    try {
      await updatePriority(identifier, priority);
      await refreshBacklog();
    } catch {
      setError(true);
    } finally {
      setUpdatingPriority(null);
    }
  };

  const onSaveSpecs = async (identifier: string) => {
    setSavingSpecs(true);
    setError(false);

    try {
      const savedSpecs = await setStorySpecs(identifier, specDraft);
      setSpecDraft({
        acceptance_criteria: savedSpecs.acceptance_criteria,
        test_notes: savedSpecs.test_notes,
      });
    } catch {
      setError(true);
    } finally {
      setSavingSpecs(false);
    }
  };

  const handleDrop = async (targetIdentifier: string) => {
    if (draggingId === null || draggingId === targetIdentifier) {
      setDraggingId(null);
      return;
    }

    const draggedIndex = backlog.findIndex((item) => item.identifier === draggingId);
    const targetIndex = backlog.findIndex((item) => item.identifier === targetIdentifier);

    if (draggedIndex === -1 || targetIndex === -1) {
      setDraggingId(null);
      return;
    }

    const targetItem = backlog[targetIndex];
    const newPriority = targetItem.priority ?? 0;
    const reordered = [...backlog];
    const [draggedItem] = reordered.splice(draggedIndex, 1);

    reordered.splice(targetIndex, 0, {
      ...draggedItem,
      priority: newPriority,
    });
    setBacklog(reordered);

    try {
      setError(false);
      await updatePriority(draggingId, newPriority);
      await refreshBacklog();
    } catch {
      setError(true);
    } finally {
      setDraggingId(null);
    }
  };

  const filteredBacklog = backlog.filter((item) => {
    const done = DONE_STATES.has(item.state ?? '');
    if (backlogFilter === 'active' && done) return false;
    if (backlogFilter === 'todo' && item.state !== 'Todo') return false;
    if (backlogFilter === 'inprogress' && item.state !== 'In Progress') return false;
    if (backlogFilter === 'done' && !done) return false;
    if (priorityFilter !== 'all' && item.priority !== priorityFilter) return false;
    return true;
  });

  const groupedBacklog = Array.from(
    filteredBacklog.reduce((groups, item) => {
      const epic = item.parent ?? 'No epic';
      const stories = groups.get(epic) ?? [];
      stories.push(item);
      groups.set(epic, stories);
      return groups;
    }, new Map<string, BacklogItem[]>())
  ).sort(([firstEpic], [secondEpic]) => {
    if (firstEpic === 'No epic') return 1;
    if (secondEpic === 'No epic') return -1;
    return firstEpic.localeCompare(secondEpic);
  });

  const renderExpandedStory = (item: BacklogItem) => {
    const done = DONE_STATES.has(item.state ?? '');

    return (
      <div className="mt-3 border-t border-border pt-3">
        {item.description ? (
          <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-foreground">
            {item.description}
          </p>
        ) : (
          <p className="text-sm text-muted">No description.</p>
        )}
        <div className="mt-4 space-y-3">
          <h4 className="text-xs font-semibold uppercase tracking-wide text-muted">Specs</h4>
          {loadingSpecs ? (
            <p className="text-sm text-muted">Loading specs…</p>
          ) : (
            <>
              <div>
                <label
                  htmlFor={`acceptance-criteria-${item.identifier}`}
                  className="text-xs font-medium text-muted"
                >
                  Acceptance criteria
                </label>
                <textarea
                  id={`acceptance-criteria-${item.identifier}`}
                  value={specDraft.acceptance_criteria}
                  onChange={(event) =>
                    setSpecDraft((current) => ({
                      ...current,
                      acceptance_criteria: event.target.value,
                    }))
                  }
                  placeholder="e.g. Given/When/Then…"
                  rows={3}
                  className="mt-1 w-full rounded border border-border bg-surface px-3 py-2 text-sm text-foreground placeholder:text-muted focus:border-primary focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor={`test-notes-${item.identifier}`}
                  className="text-xs font-medium text-muted"
                >
                  Test notes
                </label>
                <textarea
                  id={`test-notes-${item.identifier}`}
                  value={specDraft.test_notes}
                  onChange={(event) =>
                    setSpecDraft((current) => ({
                      ...current,
                      test_notes: event.target.value,
                    }))
                  }
                  placeholder="Manual test steps, edge cases…"
                  rows={3}
                  className="mt-1 w-full rounded border border-border bg-surface px-3 py-2 text-sm text-foreground placeholder:text-muted focus:border-primary focus:outline-none"
                />
              </div>
              <Button
                variant="primary"
                size="sm"
                className="w-full sm:w-auto"
                onClick={() => void onSaveSpecs(item.identifier)}
                disabled={loadingSpecs || savingSpecs}
              >
                {savingSpecs ? 'Saving…' : 'Save specs'}
              </Button>
            </>
          )}
        </div>
        {(item.parent || item.url || item.created_at) && (
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
            {item.parent && <span>Epic: {item.parent}</span>}
            {item.created_at && <span>Created: {new Date(item.created_at).toLocaleString()}</span>}
            {item.url && (
              <a
                href={item.url}
                target="_blank"
                rel="noreferrer"
                className="text-primary hover:underline"
              >
                Open story
              </a>
            )}
          </div>
        )}
        <div className="mt-3 flex items-center gap-2">
          <label htmlFor={`priority-${item.identifier}`} className="text-xs font-medium text-muted">
            Priority
          </label>
          <select
            id={`priority-${item.identifier}`}
            value={item.priority ?? 0}
            onChange={(event) => void onPriorityChange(item.identifier, Number(event.target.value))}
            disabled={done || updatingPriority === item.identifier}
            className="rounded border border-border bg-surface px-2 py-1 text-xs text-foreground"
          >
            <option value={0}>None</option>
            <option value={1}>Urgent</option>
            <option value={2}>High</option>
            <option value={3}>Medium</option>
            <option value={4}>Low</option>
          </select>
          {updatingPriority === item.identifier && (
            <span className="text-xs text-muted">Saving…</span>
          )}
        </div>
        {item.state !== 'In Progress' && !done && (
          <div className="mt-3">
            <Button
              variant="primary"
              size="sm"
              className="w-full sm:w-auto"
              onClick={() => void onPickStory(item.identifier)}
              disabled={retiring === item.identifier || enhancing === item.identifier}
            >
              {retiring === item.identifier ? 'Picking…' : 'Pick this now'}
            </Button>
          </div>
        )}
        <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
          <ClearableInput
            value={enhanceInput}
            onChange={setEnhanceInput}
            placeholder="Enhance this story (e.g. add acceptance criteria)"
            className="px-3 py-2"
            disabled={done}
          />
          <Button
            variant="outline"
            size="sm"
            className="w-full sm:w-auto"
            onClick={() => void onEnhance(item.identifier)}
            disabled={
              done ||
              enhancing === item.identifier ||
              retiring === item.identifier ||
              !enhanceInput.trim()
            }
          >
            <Wand2 aria-hidden className="h-3.5 w-3.5" />
            {enhancing === item.identifier ? '…' : 'Enhance'}
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="w-full sm:w-auto"
            onClick={() => void onCancelStory(item.identifier)}
            disabled={done || retiring === item.identifier || enhancing === item.identifier}
          >
            {retiring === item.identifier ? 'Canceling…' : 'No longer required'}
          </Button>
          {!done && (
            <Button
              variant="ghost"
              size="sm"
              className="w-full sm:w-auto"
              onClick={() => void onArchiveStory(item.identifier)}
              disabled={retiring === item.identifier || enhancing === item.identifier}
            >
              {retiring === item.identifier ? 'Archiving…' : 'Archive'}
            </Button>
          )}
          <Button
            variant="ghost"
            size="sm"
            className="w-full text-danger sm:w-auto"
            onClick={() => void onDeleteStory(item.identifier)}
            disabled={retiring === item.identifier || enhancing === item.identifier}
          >
            {retiring === item.identifier ? 'Deleting…' : 'Delete'}
          </Button>
        </div>
      </div>
    );
  };

  return (
    <div className="mx-auto max-w-4xl">
      <PONav />
      <PageHeader
        title="Backlog"
        description="Review, prioritize, enhance, and manage product-owner stories."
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

      <section className="mt-6">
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
              onClick={() => setBacklogFilter('todo')}
              className={`rounded px-3 py-1.5 text-sm font-medium transition-colors ${
                backlogFilter === 'todo'
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted hover:text-foreground'
              }`}
            >
              Todo
            </button>
            <button
              type="button"
              onClick={() => setBacklogFilter('inprogress')}
              className={`rounded px-3 py-1.5 text-sm font-medium transition-colors ${
                backlogFilter === 'inprogress'
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted hover:text-foreground'
              }`}
            >
              In Progress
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
          <div className="flex gap-1 rounded-card border border-border bg-surface p-1">
            {PRIORITY_FILTERS.map((filter) => (
              <button
                key={String(filter.value)}
                type="button"
                onClick={() => setPriorityFilter(filter.value)}
                className={`rounded px-3 py-1.5 text-sm font-medium transition-colors ${
                  priorityFilter === filter.value
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted hover:text-foreground'
                }`}
              >
                {filter.label}
              </button>
            ))}
          </div>
          <span className="text-xs text-muted">
            {filteredBacklog.length} of {backlog.length}
          </span>
          <div className="ml-auto flex gap-1 rounded-card border border-border bg-surface p-1">
            {VIEW_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => setView(option.value)}
                className={`rounded px-3 py-1.5 text-sm font-medium transition-colors ${
                  view === option.value
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted hover:text-foreground'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        {loadingBacklog ? (
          <Skeleton rows={6} />
        ) : view === 'board' ? (
          <div className="grid gap-4 md:grid-cols-3">
            {[
              {
                name: 'Backlog',
                matches: (item: BacklogItem) => item.state === 'Backlog' || item.state === 'Todo',
              },
              {
                name: 'In Progress',
                matches: (item: BacklogItem) => item.state === 'In Progress',
              },
              {
                name: 'Done',
                matches: (item: BacklogItem) => DONE_STATES.has(item.state ?? ''),
              },
            ].map((column) => {
              const stories = filteredBacklog.filter(column.matches);
              return (
                <section
                  key={column.name}
                  className="rounded-card border border-border bg-surface p-3"
                >
                  <h4 className="mb-3 text-sm font-semibold text-foreground">
                    {column.name} <span className="text-muted">({stories.length})</span>
                  </h4>
                  {stories.length === 0 ? (
                    <p className="py-2 text-sm text-muted">Empty</p>
                  ) : (
                    <ul className="space-y-1">
                      {stories.map((item) => {
                        const expanded = expandedId === item.identifier;
                        return (
                          <li
                            key={item.identifier}
                            className="rounded border border-border bg-surface-muted px-3 py-2"
                          >
                            <button
                              type="button"
                              onClick={() => setExpandedId(expanded ? null : item.identifier)}
                              className="flex w-full flex-col gap-2 text-left"
                            >
                              <StoryRow
                                identifier={item.identifier}
                                title={item.title}
                                state={item.state}
                                priority={item.priority}
                                labels={item.labels}
                                createdAt={item.created_at}
                              />
                            </button>
                            {expanded && renderExpandedStory(item)}
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </section>
              );
            })}
          </div>
        ) : view === 'grouped' ? (
          filteredBacklog.length === 0 ? (
            <EmptyNote>No backlog items.</EmptyNote>
          ) : (
            <div className="space-y-4">
              {groupedBacklog.map(([epic, stories]) => (
                <section key={epic} className="rounded-card border border-border bg-surface p-3">
                  <h4 className="mb-3 text-sm font-semibold text-foreground">
                    <strong>{epic}</strong>{' '}
                    <span className="font-normal text-muted">({stories.length})</span>
                  </h4>
                  <ul className="space-y-1">
                    {stories.map((item) => {
                      const expanded = expandedId === item.identifier;

                      return (
                        <li
                          key={item.identifier}
                          className="rounded border border-border bg-surface-muted px-3 py-2"
                        >
                          <button
                            type="button"
                            onClick={() => setExpandedId(expanded ? null : item.identifier)}
                            className="flex w-full flex-col gap-1 text-left"
                          >
                            <StoryRow
                              identifier={item.identifier}
                              title={item.title}
                              state={item.state}
                              priority={item.priority}
                              labels={item.labels}
                              createdAt={item.created_at}
                            />
                            <span className="text-xs text-muted">
                              Assignee: {item.assignee ?? 'Unassigned'}
                            </span>
                          </button>
                          {expanded && renderExpandedStory(item)}
                        </li>
                      );
                    })}
                  </ul>
                </section>
              ))}
            </div>
          )
        ) : filteredBacklog.length === 0 ? (
          <EmptyNote>No backlog items.</EmptyNote>
        ) : (
          <ul className="space-y-1">
            {filteredBacklog.map((item) => {
              const expanded = expandedId === item.identifier;
              const done = DONE_STATES.has(item.state ?? '');

              return (
                <li
                  key={item.identifier}
                  draggable={!done}
                  onDragStart={(event) => {
                    if (done) return;
                    setDraggingId(item.identifier);
                    event.dataTransfer.effectAllowed = 'move';
                  }}
                  onDragOver={(event) => {
                    event.preventDefault();
                    event.dataTransfer.dropEffect = 'move';
                  }}
                  onDrop={() => void handleDrop(item.identifier)}
                  onDragEnd={() => setDraggingId(null)}
                  className={`rounded border border-border bg-surface px-3 py-2 ${
                    draggingId === item.identifier ? 'opacity-50' : ''
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setExpandedId(expanded ? null : item.identifier)}
                    className="flex w-full flex-col gap-2 text-left sm:flex-row sm:items-center sm:justify-between"
                  >
                    <StoryRow
                      identifier={item.identifier}
                      title={item.title}
                      state={item.state}
                      priority={item.priority}
                      labels={item.labels}
                      createdAt={item.created_at}
                    />
                  </button>
                  {expanded && renderExpandedStory(item)}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
