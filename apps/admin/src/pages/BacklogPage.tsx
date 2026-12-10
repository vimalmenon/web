import { useCallback, useEffect, useState } from 'react';
import { ClipboardList, RefreshCw, Wand2 } from 'lucide-react';
import {
  archiveStory,
  cancelStory,
  deleteStory,
  enhanceStory,
  getBacklog,
  pickStory,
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
  const [view, setView] = useState<'list' | 'board'>('list');
  const [draggingId, setDraggingId] = useState<string | null>(null);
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
            {(['list', 'board'] as const).map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setView(option)}
                className={`rounded px-3 py-1.5 text-sm font-medium capitalize transition-colors ${
                  view === option
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted hover:text-foreground'
                }`}
              >
                {option}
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
                        const done = DONE_STATES.has(item.state ?? '');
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
                              />
                            </button>
                            {expanded && (
                              <div className="mt-3 border-t border-border pt-3">
                                {item.description ? (
                                  <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-foreground">
                                    {item.description}
                                  </p>
                                ) : (
                                  <p className="text-sm text-muted">No description.</p>
                                )}
                                {(item.parent || item.url) && (
                                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
                                    {item.parent && <span>Epic: {item.parent}</span>}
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
                                  <label
                                    htmlFor={`priority-${item.identifier}`}
                                    className="text-xs font-medium text-muted"
                                  >
                                    Priority
                                  </label>
                                  <select
                                    id={`priority-${item.identifier}`}
                                    value={item.priority ?? 0}
                                    onChange={(event) =>
                                      void onPriorityChange(
                                        item.identifier,
                                        Number(event.target.value)
                                      )
                                    }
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
                                      disabled={
                                        retiring === item.identifier ||
                                        enhancing === item.identifier
                                      }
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
                                    disabled={
                                      done ||
                                      retiring === item.identifier ||
                                      enhancing === item.identifier
                                    }
                                  >
                                    {retiring === item.identifier
                                      ? 'Canceling…'
                                      : 'No longer required'}
                                  </Button>
                                  {!done && (
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      className="w-full sm:w-auto"
                                      onClick={() => void onArchiveStory(item.identifier)}
                                      disabled={
                                        retiring === item.identifier ||
                                        enhancing === item.identifier
                                      }
                                    >
                                      {retiring === item.identifier ? 'Archiving…' : 'Archive'}
                                    </Button>
                                  )}
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="w-full text-danger sm:w-auto"
                                    onClick={() => void onDeleteStory(item.identifier)}
                                    disabled={
                                      retiring === item.identifier || enhancing === item.identifier
                                    }
                                  >
                                    {retiring === item.identifier ? 'Deleting…' : 'Delete'}
                                  </Button>
                                </div>
                              </div>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </section>
              );
            })}
          </div>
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
                    />
                  </button>
                  {expanded && (
                    <div className="mt-3 border-t border-border pt-3">
                      {item.description ? (
                        <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-foreground">
                          {item.description}
                        </p>
                      ) : (
                        <p className="text-sm text-muted">No description.</p>
                      )}
                      {(item.parent || item.url) && (
                        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
                          {item.parent && <span>Epic: {item.parent}</span>}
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
                        <label
                          htmlFor={`priority-${item.identifier}`}
                          className="text-xs font-medium text-muted"
                        >
                          Priority
                        </label>
                        <select
                          id={`priority-${item.identifier}`}
                          value={item.priority ?? 0}
                          onChange={(event) =>
                            void onPriorityChange(item.identifier, Number(event.target.value))
                          }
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
                      {item.state !== 'In Progress' && !DONE_STATES.has(item.state ?? '') && (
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
                          disabled={
                            done || retiring === item.identifier || enhancing === item.identifier
                          }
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
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
