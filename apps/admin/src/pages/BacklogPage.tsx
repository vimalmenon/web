import { useEffect, useState } from 'react';
import { ChevronDown, ClipboardList, Plus, RefreshCw, Search, Wand2 } from 'lucide-react';
import {
  archiveStory,
  cancelStory,
  completeStory,
  createStoryIntake,
  deleteStory,
  enhanceStory,
  getStorySpecs,
  pickStory,
  setStorySpecs,
  suggestNext,
  transitionStory,
  updatePriority,
} from '../lib/helios';
import type { BacklogItem, NextSuggestion } from '../lib/helios';
import { useStoryFeatures } from '../lib/storyFeatures';
import {
  Badge,
  Button,
  Card,
  ClearableInput,
  EmptyNote,
  ErrorNote,
  PageHeader,
  PONav,
  Skeleton,
  StoryRow,
  StorySpecs,
  Tabs,
} from '../components/ui';
import type { StorySpecValues } from '../components/ui';
import { computeDurations } from '../lib/formatDuration';
import { DONE_STATES } from '../lib/po';
import { useProductOwnerData } from '../context/ProductOwnerDataContext';

const PRIORITY_FILTERS: { value: 'all' | number; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 1, label: 'Urgent' },
  { value: 2, label: 'High' },
  { value: 3, label: 'Medium' },
  { value: 4, label: 'Low' },
];

const STATUS_FILTERS = [
  { value: 'active', label: 'Active' },
  { value: 'todo', label: 'Todo' },
  { value: 'inprogress', label: 'In Progress' },
  { value: 'blocked', label: 'Blocked' },
  { value: 'all', label: 'All' },
  { value: 'done', label: 'Done' },
] as const;

const VIEW_OPTIONS = [
  { value: 'list', label: 'List' },
  { value: 'board', label: 'Board' },
  { value: 'grouped', label: 'Grooming' },
] as const;

const INTAKE_STATES = ['Backlog', 'Todo', 'Pending', 'Ready', 'In Progress', 'Blocked'];
const PAGE_SIZE = 10;

function DependencyBadges({
  identifier,
  blockedBy,
  blocks,
}: {
  identifier: string;
  blockedBy: Map<string, string[]>;
  blocks: Map<string, string[]>;
}) {
  const blocked = blockedBy.get(identifier);
  const blocking = blocks.get(identifier);
  if (!blocked?.length && !blocking?.length) return null;
  return (
    <div className="flex flex-wrap gap-1.5">
      {blocked && blocked.length > 0 && (
        <Badge tone="warning">Blocked by {blocked.join(', ')}</Badge>
      )}
      {blocking && blocking.length > 0 && <Badge tone="info">Blocks {blocking.join(', ')}</Badge>}
    </div>
  );
}

function MetaPill({ children }: { children: React.ReactNode }) {
  return <span className="rounded-full bg-surface-muted px-2 py-1">{children}</span>;
}

export default function BacklogPage() {
  const {
    backlog,
    setBacklog,
    dependencyMaps,
    dates,
    loadingBacklog,
    error,
    setError,
    expandedId,
    setExpandedId,
    backlogFilter,
    setBacklogFilter,
    priorityFilter,
    setPriorityFilter,
    view,
    setView,
    page,
    setPage,
    refreshBacklog,
    loadDependencies,
  } = useProductOwnerData();
  const [ticketSearch, setTicketSearch] = useState('');
  const [enhanceInput, setEnhanceInput] = useState('');
  const [enhancing, setEnhancing] = useState<string | null>(null);
  const [retiring, setRetiring] = useState<string | null>(null);
  const [preBlockState, setPreBlockState] = useState<Record<string, string>>({});
  const [updatingPriority, setUpdatingPriority] = useState<string | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [specDraft, setSpecDraft] = useState<StorySpecValues>({
    acceptance_criteria: '',
    test_notes: '',
    copilot_prompt: '',
    blocked_by: [],
  });
  const [loadingSpecs, setLoadingSpecs] = useState(false);
  const [savingSpecs, setSavingSpecs] = useState(false);
  const [intakeOpen, setIntakeOpen] = useState(false);
  const [intakeTitle, setIntakeTitle] = useState('');
  const [intakeDescription, setIntakeDescription] = useState('');
  const [intakePriority, setIntakePriority] = useState(3);
  const [intakeEpic, setIntakeEpic] = useState('');
  const [intakeState, setIntakeState] = useState('Backlog');
  const [submittingIntake, setSubmittingIntake] = useState(false);
  const { featureFor } = useStoryFeatures();
  const [suggestNextData, setSuggestNextData] = useState<NextSuggestion[]>([]);
  const [suggestNextLoading, setSuggestNextLoading] = useState(true);
  const [suggestNextError, setSuggestNextError] = useState(false);

  const loadSuggestNext = async (isCancelled: () => boolean = () => false) => {
    setSuggestNextLoading(true);
    setSuggestNextError(false);
    try {
      const result = await suggestNext();
      if (!isCancelled()) setSuggestNextData(result.backlog.slice(0, 5));
    } catch {
      if (!isCancelled()) setSuggestNextError(true);
    } finally {
      if (!isCancelled()) setSuggestNextLoading(false);
    }
  };

  useEffect(() => {
    let cancelled = false;
    void loadSuggestNext(() => cancelled);
    return () => {
      cancelled = true;
    };
  }, []);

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
          copilot_prompt: storySpecs.copilot_prompt,
          blocked_by: storySpecs.blocked_by ?? [],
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
      void loadSuggestNext();
    } catch {
      setError(true);
    } finally {
      setRetiring(null);
    }
  };

  const onTransition = async (identifier: string, state: string) => {
    setRetiring(identifier);
    setError(false);
    try {
      await transitionStory(identifier, state);
      setExpandedId(null);
      await refreshBacklog();
    } catch {
      setError(true);
    } finally {
      setRetiring(null);
    }
  };

  const onCompleteStory = async (identifier: string) => {
    setRetiring(identifier);
    setError(false);
    try {
      await completeStory(identifier);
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
        copilot_prompt: savedSpecs.copilot_prompt,
        blocked_by: savedSpecs.blocked_by ?? [],
      });
      await loadDependencies();
    } catch {
      setError(true);
    } finally {
      setSavingSpecs(false);
    }
  };

  const onSubmitIntake = async () => {
    const title = intakeTitle.trim();
    if (!title) return;
    setSubmittingIntake(true);
    setError(false);
    try {
      await createStoryIntake({
        title,
        description: intakeDescription.trim(),
        priority: intakePriority,
        parent: intakeEpic || null,
        state: intakeState,
      });
      setIntakeTitle('');
      setIntakeDescription('');
      setIntakePriority(3);
      setIntakeEpic('');
      setIntakeState('Backlog');
      setIntakeOpen(false);
      await refreshBacklog();
    } catch {
      setError(true);
    } finally {
      setSubmittingIntake(false);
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

  const search = ticketSearch.toLowerCase().replace(/[\s-]+/g, '');
  const filteredBacklog = backlog.filter((item) => {
    const done = DONE_STATES.has(item.state ?? '');
    if (backlogFilter === 'active' && done) return false;
    if (backlogFilter === 'todo' && item.state !== 'Todo') return false;
    if (backlogFilter === 'inprogress' && item.state !== 'In Progress') return false;
    if (backlogFilter === 'blocked' && item.state !== 'Blocked') return false;
    if (backlogFilter === 'done' && !done) return false;
    if (priorityFilter !== 'all' && item.priority !== priorityFilter) return false;
    if (
      !item.identifier
        .toLowerCase()
        .replace(/[\s-]+/g, '')
        .includes(search)
    )
      return false;
    return true;
  });

  const pageCount = Math.ceil(filteredBacklog.length / PAGE_SIZE);
  const currentPage = pageCount === 0 ? 0 : Math.min(page, pageCount - 1);
  const pageStart = currentPage * PAGE_SIZE;
  const paginatedBacklog = filteredBacklog.slice(pageStart, pageStart + PAGE_SIZE);

  const groupedBacklog = Array.from(
    paginatedBacklog.reduce((groups, item) => {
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

  const epicIds = new Set(
    backlog.map((item) => item.parent).filter((p): p is string => Boolean(p))
  );
  const epicOptions = backlog
    .filter((item) => epicIds.has(item.identifier))
    .sort((a, b) => a.identifier.localeCompare(b.identifier));

  const renderExpandedStory = (item: BacklogItem) => {
    const done = DONE_STATES.has(item.state ?? '');

    return (
      <div className="mt-3 space-y-3 border-t border-border pt-3">
        <div className="rounded-card border border-border bg-surface-muted/20 p-3 sm:p-4">
          <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-muted">
            Description
          </p>
          {item.description ? (
            <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-foreground">
              {item.description}
            </p>
          ) : (
            <p className="text-sm text-muted">No description.</p>
          )}
        </div>
        <StorySpecs
          identifier={item.identifier}
          values={specDraft}
          loading={loadingSpecs}
          readOnly={done}
          saving={savingSpecs}
          onChange={setSpecDraft}
          onSave={() => void onSaveSpecs(item.identifier)}
        />
        {(item.parent ||
          item.url ||
          item.created_at ||
          dates.get(item.identifier)?.started_at ||
          dates.get(item.identifier)?.completed_at) && (
          <div className="rounded-card border border-border bg-surface p-3 sm:p-4">
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-muted">
              Story details
            </p>
            <div className="grid gap-2 text-[11px] text-muted sm:grid-cols-2">
              {item.parent && <MetaPill>Epic: {item.parent}</MetaPill>}
              {item.created_at && (
                <MetaPill>Created: {new Date(item.created_at).toLocaleString()}</MetaPill>
              )}
              {dates.get(item.identifier)?.started_at && (
                <MetaPill>
                  Started: {new Date(dates.get(item.identifier)!.started_at!).toLocaleString()}
                </MetaPill>
              )}
              {dates.get(item.identifier)?.completed_at && (
                <MetaPill>
                  Completed: {new Date(dates.get(item.identifier)!.completed_at!).toLocaleString()}
                </MetaPill>
              )}
              {item.url && (
                <a
                  href={item.url}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-full bg-primary/10 px-2 py-1 text-center font-medium text-primary hover:bg-primary/15"
                >
                  Open story
                </a>
              )}
            </div>
          </div>
        )}
        {!done && (
          <div className="grid gap-2 rounded-card border border-border bg-surface p-3 sm:grid-cols-2 sm:p-4 lg:flex lg:flex-wrap lg:items-center">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-muted sm:col-span-2 lg:basis-full">
              Status actions
            </p>
            <div className="flex items-center gap-2 sm:col-span-2 lg:justify-start">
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
                disabled={updatingPriority === item.identifier}
                className="min-w-28 rounded border border-border bg-surface px-2 py-1.5 text-xs text-foreground"
              >
                <option value={0}>None</option>
                <option value={1}>Urgent</option>
                <option value={2}>High</option>
                <option value={3}>Medium</option>
                <option value={4}>Low</option>
              </select>
            </div>
            {item.state !== 'In Progress' && item.state !== 'Blocked' && (
              <Button
                variant="primary"
                size="sm"
                className="w-full sm:w-auto"
                onClick={() => void onPickStory(item.identifier)}
                disabled={retiring === item.identifier || enhancing === item.identifier}
              >
                {retiring === item.identifier ? 'Picking…' : 'Pick this now'}
              </Button>
            )}
            {item.state === 'Blocked' && (
              <Button
                variant="primary"
                size="sm"
                className="w-full sm:w-auto"
                onClick={() =>
                  void onTransition(
                    item.identifier,
                    preBlockState[item.identifier] ?? 'In Progress'
                  )
                }
                disabled={retiring === item.identifier || enhancing === item.identifier}
              >
                {retiring === item.identifier ? '…' : 'Unblock'}
              </Button>
            )}
            {item.state === 'Pending' && (
              <Button
                variant="outline"
                size="sm"
                className="w-full sm:w-auto"
                onClick={() => void onTransition(item.identifier, 'Todo')}
                disabled={retiring === item.identifier || enhancing === item.identifier}
              >
                {retiring === item.identifier ? '…' : 'Mark todo'}
              </Button>
            )}
            {(item.state === 'Backlog' || item.state === 'Todo' || item.state === 'Pending') && (
              <Button
                variant="outline"
                size="sm"
                className="w-full sm:col-span-1 sm:w-auto"
                onClick={() => void onTransition(item.identifier, 'Ready')}
                disabled={retiring === item.identifier || enhancing === item.identifier}
              >
                {retiring === item.identifier ? '…' : 'Mark ready'}
              </Button>
            )}
            {(item.state === 'Backlog' || item.state === 'Todo') && (
              <Button
                variant="outline"
                size="sm"
                className="w-full sm:w-auto"
                onClick={() => void onTransition(item.identifier, 'Pending')}
                disabled={retiring === item.identifier || enhancing === item.identifier}
              >
                {retiring === item.identifier ? '…' : 'Mark pending'}
              </Button>
            )}
            {(item.state === 'In Progress' || item.state === 'Ready') && (
              <Button
                variant="outline"
                size="sm"
                className="w-full sm:w-auto"
                onClick={() => {
                  setPreBlockState((prev) => ({
                    ...prev,
                    [item.identifier]: item.state ?? 'In Progress',
                  }));
                  void onTransition(item.identifier, 'Blocked');
                }}
                disabled={retiring === item.identifier || enhancing === item.identifier}
              >
                {retiring === item.identifier ? '…' : 'Block'}
              </Button>
            )}
            <Button
              variant="outline"
              size="sm"
              className="w-full sm:w-auto"
              onClick={() => void onCompleteStory(item.identifier)}
              disabled={retiring === item.identifier || enhancing === item.identifier}
            >
              {retiring === item.identifier ? 'Completing…' : 'Mark done'}
            </Button>
          </div>
        )}
        <div className="grid gap-3 rounded-card border border-border bg-surface p-3 sm:grid-cols-2 sm:p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-muted sm:col-span-2">
            {!done ? 'Enhance and lifecycle' : 'Lifecycle'}
          </p>
          {!done && (
            <>
              <ClearableInput
                value={enhanceInput}
                onChange={setEnhanceInput}
                placeholder="Enhance this story (e.g. add acceptance criteria)"
                aria-label={`Enhancement instruction for ${item.identifier}`}
                wrapperClassName="sm:col-span-2"
                className="px-3 py-2"
              />
              <Button
                variant="outline"
                size="sm"
                className="w-full sm:w-auto"
                onClick={() => void onEnhance(item.identifier)}
                disabled={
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
                disabled={retiring === item.identifier || enhancing === item.identifier}
              >
                {retiring === item.identifier ? 'Canceling…' : 'No longer required'}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="w-full"
                onClick={() => void onArchiveStory(item.identifier)}
                disabled={retiring === item.identifier || enhancing === item.identifier}
              >
                {retiring === item.identifier ? 'Archiving…' : 'Archive'}
              </Button>
            </>
          )}
          <Button
            variant="ghost"
            size="sm"
            className="w-full text-danger sm:justify-self-end"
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
    <div className="mx-auto w-full">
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

      <Card className="mt-6">
        <Badge tone="primary">Pickup order — bot picks top-down</Badge>
        <h3 className="mt-2 text-sm font-semibold">Up next (pickup order)</h3>
        <p className="mt-1 text-sm leading-relaxed text-muted">
          This is the order the bot will pick these up.
        </p>
        <p className="mt-1 text-sm leading-relaxed text-muted">
          Computed from the focus-first pickup order — distinct from the manual Ready state.
        </p>
        <div className="mt-4">
          {suggestNextLoading ? (
            <Skeleton rows={3} />
          ) : suggestNextError ? (
            <ErrorNote onRetry={() => void loadSuggestNext()}>
              Could not load the pickup queue.
            </ErrorNote>
          ) : suggestNextData.length === 0 ? (
            <EmptyNote>No stories queued for pickup yet.</EmptyNote>
          ) : (
            <ul className="space-y-2">
              {suggestNextData.map((item, index) => {
                const backlogItem = backlog.find((b) => b.identifier === item.identifier);
                return (
                  <li
                    key={item.identifier}
                    className="rounded border border-border bg-surface-muted px-3 py-2"
                  >
                    <StoryRow
                      identifier={item.identifier}
                      title={item.title}
                      priority={item.priority}
                      state={backlogItem?.state}
                      category={backlogItem ? featureFor(backlogItem.identifier) : undefined}
                      epic={item.epic}
                      left={
                        <Badge tone={index === 0 ? 'primary' : 'neutral'}>
                          #{index + 1}
                          {index === 0 ? ' next' : ''}
                        </Badge>
                      }
                      right={
                        <Button
                          variant="primary"
                          size="sm"
                          className="w-full sm:w-auto"
                          onClick={() => void onPickStory(item.identifier)}
                          disabled={retiring === item.identifier}
                        >
                          {retiring === item.identifier ? 'Picking…' : 'Pick this'}
                        </Button>
                      }
                    />
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </Card>

      <div className="mt-6">
        <Button
          variant={intakeOpen ? 'ghost' : 'primary'}
          size="sm"
          className="w-full sm:w-auto"
          onClick={() => setIntakeOpen((open) => !open)}
        >
          <Plus aria-hidden className="h-3.5 w-3.5" />
          {intakeOpen ? 'Cancel' : 'New story'}
        </Button>

        {intakeOpen && (
          <Card className="mt-3">
            <h3 className="text-sm font-semibold">Intake a new story</h3>
            <p className="mt-1 text-xs text-muted">
              Capture a story directly — title, description, priority, epic, and status.
            </p>
            <div className="mt-4 flex flex-col gap-3">
              <ClearableInput
                value={intakeTitle}
                onChange={setIntakeTitle}
                placeholder="Story title"
                className="px-3 py-2"
              />
              <textarea
                value={intakeDescription}
                onChange={(event) => setIntakeDescription(event.target.value)}
                placeholder="Description (optional)"
                rows={3}
                className="w-full rounded border border-border bg-surface px-3 py-2 text-sm text-foreground placeholder:text-muted focus:border-primary focus:outline-none"
              />
              <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
                <label className="flex flex-col gap-1 text-xs font-medium text-muted">
                  Priority
                  <select
                    value={intakePriority}
                    onChange={(event) => setIntakePriority(Number(event.target.value))}
                    className="rounded border border-border bg-surface px-2 py-1.5 text-xs text-foreground"
                  >
                    <option value={0}>None</option>
                    <option value={1}>Urgent</option>
                    <option value={2}>High</option>
                    <option value={3}>Medium</option>
                    <option value={4}>Low</option>
                  </select>
                </label>
                <label className="flex flex-col gap-1 text-xs font-medium text-muted">
                  Epic
                  <select
                    value={intakeEpic}
                    onChange={(event) => setIntakeEpic(event.target.value)}
                    className="rounded border border-border bg-surface px-2 py-1.5 text-xs text-foreground"
                  >
                    <option value="">No epic</option>
                    {epicOptions.map((epic) => (
                      <option key={epic.identifier} value={epic.identifier}>
                        {epic.identifier} — {epic.title}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="flex flex-col gap-1 text-xs font-medium text-muted">
                  Status
                  <select
                    value={intakeState}
                    onChange={(event) => setIntakeState(event.target.value)}
                    className="rounded border border-border bg-surface px-2 py-1.5 text-xs text-foreground"
                  >
                    {INTAKE_STATES.map((state) => (
                      <option key={state} value={state}>
                        {state}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <div className="flex flex-col gap-2 sm:flex-row">
                <Button
                  variant="primary"
                  size="sm"
                  className="w-full sm:w-auto"
                  onClick={() => void onSubmitIntake()}
                  disabled={submittingIntake || !intakeTitle.trim()}
                >
                  {submittingIntake ? 'Adding…' : 'Add story'}
                </Button>
              </div>
            </div>
          </Card>
        )}
      </div>

      {error && (
        <ErrorNote onRetry={() => void refreshBacklog()}>
          Could not reach the product-owner backend.
        </ErrorNote>
      )}

      <section className="mt-6">
        <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-muted">
          <ClipboardList aria-hidden className="h-4 w-4" />
          Backlog
        </h3>

        <div className="mb-3 rounded-card border border-border bg-surface p-3">
          <details className="group">
            <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary [&::-webkit-details-marker]:hidden">
              <span className="font-semibold text-foreground">Filters</span>
              <span className="min-w-0 flex-1 text-xs text-muted">
                Status: {STATUS_FILTERS.find((option) => option.value === backlogFilter)?.label}
                {' · '}Priority:{' '}
                {PRIORITY_FILTERS.find((option) => option.value === priorityFilter)?.label}
                {' · '}View: {VIEW_OPTIONS.find((option) => option.value === view)?.label}
              </span>
              <span aria-live="polite" aria-atomic="true" className="shrink-0 text-xs text-muted">
                {filteredBacklog.length} of {backlog.length}
                <span className="sr-only"> tickets match</span>
              </span>
              <ChevronDown
                aria-hidden
                className="h-4 w-4 shrink-0 text-muted transition-transform group-open:rotate-180"
              />
            </summary>
            <div className="mt-3 grid gap-3 lg:grid-cols-[1fr_1fr_auto] lg:items-end">
              <div className="min-w-0">
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-muted">
                  Status
                </p>
                <Tabs
                  aria-label="Backlog status"
                  options={STATUS_FILTERS}
                  value={backlogFilter}
                  onValueChange={(value) => {
                    setBacklogFilter(value);
                    setPage(0);
                  }}
                  gridMobile
                  className="w-full"
                />
              </div>
              <div className="min-w-0">
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-muted">
                  Priority
                </p>
                <Tabs
                  aria-label="Backlog priority"
                  options={PRIORITY_FILTERS}
                  value={priorityFilter}
                  onValueChange={(value) => {
                    setPriorityFilter(value);
                    setPage(0);
                  }}
                  gridMobile
                  className="w-full"
                />
              </div>
              <div className="flex flex-col gap-2 lg:items-stretch">
                <Tabs
                  aria-label="Backlog view"
                  options={VIEW_OPTIONS}
                  value={view}
                  onValueChange={(value) => {
                    setView(value);
                    setPage(0);
                  }}
                  grow
                  className="w-full lg:w-fit"
                />
              </div>
            </div>
          </details>
          <div className="mt-4">
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-muted">
              Search tickets
            </p>
            <div className="relative">
              <Search
                aria-hidden
                className="pointer-events-none absolute left-3 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-muted"
              />
              <ClearableInput
                value={ticketSearch}
                onChange={(value) => {
                  setTicketSearch(value);
                  setPage(0);
                }}
                aria-label="Search tickets"
                placeholder="e.g. COM-855 or 855"
                className="py-2 pl-9"
              />
            </div>
            <p className="mt-1 text-xs text-muted">
              Searches loaded stories within the selected status and priority.
            </p>
          </div>
        </div>

        {filteredBacklog.length > 0 && (
          <div className="mb-3 flex flex-col gap-2 rounded-card border border-border bg-surface px-3 py-2 text-xs text-muted sm:flex-row sm:items-center sm:justify-between">
            <span className="text-center font-medium sm:text-left">
              Showing {pageStart + 1}-{Math.min(pageStart + PAGE_SIZE, filteredBacklog.length)} of{' '}
              {filteredBacklog.length}
            </span>
            {pageCount > 1 && (
              <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full"
                  disabled={currentPage === 0}
                  onClick={() => setPage((value) => Math.max(0, value - 1))}
                >
                  Previous
                </Button>
                <span className="whitespace-nowrap text-center">
                  Page {currentPage + 1} of {pageCount}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full"
                  disabled={currentPage >= pageCount - 1}
                  onClick={() => setPage((value) => Math.min(pageCount - 1, value + 1))}
                >
                  Next
                </Button>
              </div>
            )}
          </div>
        )}

        {loadingBacklog ? (
          <Skeleton rows={6} />
        ) : search && filteredBacklog.length === 0 ? (
          <EmptyNote>
            No matching tickets. Check the number, status, and priority filters.
          </EmptyNote>
        ) : view === 'board' ? (
          <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
            {[
              {
                name: 'Backlog',
                matches: (item: BacklogItem) => item.state === 'Backlog',
              },
              {
                name: 'Pending',
                matches: (item: BacklogItem) => item.state === 'Pending',
              },
              {
                name: 'Todo',
                matches: (item: BacklogItem) => item.state === 'Todo',
              },
              {
                name: 'Ready (marked manually)',
                matches: (item: BacklogItem) => item.state === 'Ready',
              },
              {
                name: 'In Progress',
                matches: (item: BacklogItem) => item.state === 'In Progress',
              },
              {
                name: 'Blocked',
                matches: (item: BacklogItem) => item.state === 'Blocked',
              },
              {
                name: 'Done',
                matches: (item: BacklogItem) => DONE_STATES.has(item.state ?? ''),
              },
            ].map((column) => {
              const stories = paginatedBacklog.filter(column.matches);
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
                                description={item.description}
                                state={item.state}
                                priority={item.priority}
                                labels={item.labels}
                                createdAt={item.created_at}
                                startedAt={item.started_at}
                                completedAt={item.completed_at}
                                category={featureFor(item.identifier)}
                              />
                            </button>
                            <DependencyBadges
                              identifier={item.identifier}
                              blockedBy={dependencyMaps.blockedBy}
                              blocks={dependencyMaps.blocks}
                            />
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
                  <div className="mb-3 flex flex-col gap-2">
                    <h4 className="text-sm font-semibold text-foreground">
                      <strong className="break-words">{epic}</strong>{' '}
                      <span className="font-normal text-muted">({stories.length})</span>
                    </h4>
                    {(() => {
                      const epicItem = backlog.find((item) => item.identifier === epic);
                      if (!epicItem) return null;
                      const epicDurations = computeDurations(
                        epicItem.created_at,
                        epicItem.started_at,
                        epicItem.completed_at
                      );
                      return (
                        <div className="flex flex-wrap gap-x-3 gap-y-1">
                          {epicItem.created_at && (
                            <span className="text-[11px] text-muted">
                              Created {new Date(epicItem.created_at).toLocaleString()}
                            </span>
                          )}
                          {epicItem.started_at && (
                            <span className="text-[11px] text-muted">
                              Started {new Date(epicItem.started_at).toLocaleString()}
                            </span>
                          )}
                          {epicItem.completed_at && (
                            <span className="text-[11px] text-muted">
                              Completed {new Date(epicItem.completed_at).toLocaleString()}
                            </span>
                          )}
                          {epicDurations.total ? (
                            <span className="flex flex-wrap gap-1">
                              <Badge tone="neutral" className="text-sm">
                                Total: {epicDurations.total}
                              </Badge>
                              {epicDurations.worked && (
                                <Badge tone="info" className="text-sm">
                                  Worked: {epicDurations.worked}
                                </Badge>
                              )}
                            </span>
                          ) : epicDurations.inProgress ? (
                            <span className="text-sm text-muted">
                              In progress: {epicDurations.inProgress}
                            </span>
                          ) : (
                            <span className="text-sm text-muted">—</span>
                          )}
                        </div>
                      );
                    })()}
                  </div>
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
                              description={item.description}
                              state={item.state}
                              priority={item.priority}
                              labels={item.labels}
                              createdAt={item.created_at}
                              startedAt={item.started_at}
                              completedAt={item.completed_at}
                              category={featureFor(item.identifier)}
                            />
                            <span className="text-xs text-muted">
                              Assignee: {item.assignee ?? 'Unassigned'}
                            </span>
                          </button>
                          <DependencyBadges
                            identifier={item.identifier}
                            blockedBy={dependencyMaps.blockedBy}
                            blocks={dependencyMaps.blocks}
                          />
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
            {paginatedBacklog.map((item) => {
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
                      description={item.description}
                      state={item.state}
                      priority={item.priority}
                      labels={item.labels}
                      createdAt={item.created_at}
                      startedAt={item.started_at}
                      completedAt={item.completed_at}
                      category={featureFor(item.identifier)}
                    />
                  </button>
                  <DependencyBadges
                    identifier={item.identifier}
                    blockedBy={dependencyMaps.blockedBy}
                    blocks={dependencyMaps.blocks}
                  />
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
