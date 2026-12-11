import { useCallback, useEffect, useState } from 'react';
import { ClipboardList, Plus, RefreshCw, Wand2 } from 'lucide-react';
import {
  archiveStory,
  cancelStory,
  completeStory,
  createStoryIntake,
  deleteStory,
  enhanceStory,
  getAllStorySpecs,
  getBacklog,
  getStorySpecs,
  pickStory,
  setStorySpecs,
  transitionStory,
  updatePriority,
} from '../lib/helios';
import type { BacklogItem } from '../lib/helios';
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

const INTAKE_STATES = ['Backlog', 'Todo', 'Pending', 'Ready', 'In Progress', 'Blocked'];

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
  const [specDraft, setSpecDraft] = useState<StorySpecValues>({
    acceptance_criteria: '',
    test_notes: '',
    copilot_prompt: '',
    blocked_by: [],
  });
  const [loadingSpecs, setLoadingSpecs] = useState(false);
  const [savingSpecs, setSavingSpecs] = useState(false);
  const [dependencyMaps, setDependencyMaps] = useState<{
    blockedBy: Map<string, string[]>;
    blocks: Map<string, string[]>;
  }>({ blockedBy: new Map(), blocks: new Map() });
  const [dates, setDates] = useState<
    Map<string, { started_at: string | null; completed_at: string | null }>
  >(new Map());
  const [intakeOpen, setIntakeOpen] = useState(false);
  const [intakeTitle, setIntakeTitle] = useState('');
  const [intakeDescription, setIntakeDescription] = useState('');
  const [intakePriority, setIntakePriority] = useState(3);
  const [intakeEpic, setIntakeEpic] = useState('');
  const [intakeState, setIntakeState] = useState('Backlog');
  const [submittingIntake, setSubmittingIntake] = useState(false);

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

  const loadDependencies = useCallback(async () => {
    try {
      const specs = await getAllStorySpecs();
      const blockedBy = new Map<string, string[]>();
      const blocks = new Map<string, string[]>();
      const dates = new Map<string, { started_at: string | null; completed_at: string | null }>();
      for (const spec of specs) {
        const deps = spec.blocked_by ?? [];
        dates.set(spec.identifier, {
          started_at: spec.started_at ?? null,
          completed_at: spec.completed_at ?? null,
        });
        if (deps.length === 0) continue;
        blockedBy.set(spec.identifier, deps);
        for (const blocker of deps) {
          blocks.set(blocker, [...(blocks.get(blocker) ?? []), spec.identifier]);
        }
      }
      setDependencyMaps({ blockedBy, blocks });
      setDates(dates);
    } catch {
      // fail-soft: flags simply don't render
    }
  }, []);

  useEffect(() => {
    void refreshBacklog();
    void loadDependencies();
  }, [refreshBacklog, loadDependencies]);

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
        <div className="rounded-card border border-border bg-surface-muted/20 p-3">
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
          <div className="flex flex-wrap gap-2 text-[11px] text-muted">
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
                className="rounded-full bg-primary/10 px-2 py-1 font-medium text-primary hover:bg-primary/15"
              >
                Open story
              </a>
            )}
          </div>
        )}
        {!done && (
          <div className="flex flex-col gap-2 rounded-card border border-border bg-surface p-3 sm:flex-row sm:flex-wrap sm:items-center">
            <div className="flex items-center gap-2">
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
                className="rounded border border-border bg-surface px-2 py-1.5 text-xs text-foreground"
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
                onClick={() => void onTransition(item.identifier, 'In Progress')}
                disabled={retiring === item.identifier || enhancing === item.identifier}
              >
                {retiring === item.identifier ? '…' : 'Unblock'}
              </Button>
            )}
            {(item.state === 'Backlog' || item.state === 'Todo' || item.state === 'Pending') && (
              <Button
                variant="outline"
                size="sm"
                className="w-full sm:w-auto"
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
                onClick={() => void onTransition(item.identifier, 'Blocked')}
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
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
          {!done && (
            <>
              <ClearableInput
                value={enhanceInput}
                onChange={setEnhanceInput}
                placeholder="Enhance this story (e.g. add acceptance criteria)"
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
                className="w-full sm:w-auto"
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

      <div className="mt-6">
        <Button
          variant={intakeOpen ? 'ghost' : 'primary'}
          size="sm"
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

      {error && <ErrorNote>Could not reach the product-owner backend.</ErrorNote>}

      <section className="mt-6">
        <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-muted">
          <ClipboardList aria-hidden className="h-4 w-4" />
          Backlog
        </h3>

        <div className="mb-3 flex flex-wrap items-center gap-3">
          <Tabs
            aria-label="Backlog status"
            options={[
              { value: 'active', label: 'Active' },
              { value: 'todo', label: 'Todo' },
              { value: 'inprogress', label: 'In Progress' },
              { value: 'all', label: 'All' },
              { value: 'done', label: 'Done' },
            ]}
            value={backlogFilter}
            onValueChange={setBacklogFilter}
          />
          <Tabs
            aria-label="Backlog priority"
            options={PRIORITY_FILTERS}
            value={priorityFilter}
            onValueChange={setPriorityFilter}
          />
          <span className="text-xs text-muted">
            {filteredBacklog.length} of {backlog.length}
          </span>
          <Tabs
            aria-label="Backlog view"
            options={VIEW_OPTIONS}
            value={view}
            onValueChange={setView}
            className="ml-auto"
          />
        </div>

        {loadingBacklog ? (
          <Skeleton rows={6} />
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
                name: 'Ready',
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
