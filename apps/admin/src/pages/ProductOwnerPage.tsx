import { useCallback, useEffect, useState } from 'react';
import {
  ClipboardList,
  Lightbulb,
  Map,
  RefreshCw,
  Sparkles,
  Target,
  TrendingUp,
  Wand2,
} from 'lucide-react';
import {
  cancelStory,
  createStory,
  createStoryFromInput,
  decide,
  decideNextStory,
  deleteStory,
  enhanceStory,
  getBacklog,
  getFocus,
  getRoadmap,
  pickStory,
  setFocus,
  suggestFocus,
  suggestImprovements,
  suggestNext,
  suggestStory,
  syncRoadmap,
  updatePriority,
} from '../lib/helios';
import type {
  BacklogItem,
  CreatedStory,
  FocusSuggestion,
  ImprovementItem,
  NextSuggestion,
  Roadmap,
  StoryDraft,
} from '../lib/helios';
import {
  Badge,
  Button,
  Card,
  ClearableInput,
  EmptyNote,
  ErrorNote,
  PageHeader,
  Skeleton,
} from '../components/ui';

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

const PRIORITY_FILTERS: { value: 'all' | number; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 1, label: 'Urgent' },
  { value: 2, label: 'High' },
  { value: 3, label: 'Medium' },
  { value: 4, label: 'Low' },
];

export default function ProductOwnerPage() {
  const [backlog, setBacklog] = useState<BacklogItem[]>([]);
  const [recommendation, setRecommendation] = useState('');
  const [picks, setPicks] = useState<NextSuggestion[]>([]);
  const [improvements, setImprovements] = useState<ImprovementItem[]>([]);
  const [decisions, setDecisions] = useState<
    Record<string, { decision: string; identifier: string | null }>
  >({});
  const [deciding, setDeciding] = useState<string | null>(null);
  const [nextDecisions, setNextDecisions] = useState<
    Record<string, { decision: string; identifier: string | null }>
  >({});
  const [nextDeciding, setNextDeciding] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [enhanceInput, setEnhanceInput] = useState('');
  const [enhancing, setEnhancing] = useState<string | null>(null);
  const [retiring, setRetiring] = useState<string | null>(null);
  const [loadingBacklog, setLoadingBacklog] = useState(false);
  const [loadingNext, setLoadingNext] = useState(false);
  const [loadingImprovements, setLoadingImprovements] = useState(false);
  const [error, setError] = useState(false);
  const [backlogFilter, setBacklogFilter] = useState<'all' | 'active' | 'todo' | 'done'>('active');
  const [updatingPriority, setUpdatingPriority] = useState<string | null>(null);
  const [priorityFilter, setPriorityFilter] = useState<'all' | number>('all');
  const [ideaInput, setIdeaInput] = useState('');
  const [creating, setCreating] = useState(false);
  const [createdStory, setCreatedStory] = useState<CreatedStory | null>(null);
  const [suggestedStory, setSuggestedStory] = useState<StoryDraft | null>(null);
  const [loadingStory, setLoadingStory] = useState(false);
  const [addingStory, setAddingStory] = useState(false);
  const [addedStory, setAddedStory] = useState<{ identifier: string; title: string } | null>(null);
  const [roadmap, setRoadmap] = useState<Roadmap | null>(null);
  const [loadingRoadmap, setLoadingRoadmap] = useState(false);
  const [syncingRoadmap, setSyncingRoadmap] = useState(false);
  const [focus, setFocusValue] = useState<string | null>(null);
  const [focusInput, setFocusInput] = useState('');
  const [settingFocus, setSettingFocus] = useState(false);
  const [suggestedFocus, setSuggestedFocus] = useState<FocusSuggestion | null>(null);
  const [loadingFocus, setLoadingFocus] = useState(false);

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

  const refreshRoadmap = useCallback(async () => {
    setLoadingRoadmap(true);
    try {
      setRoadmap(await getRoadmap());
    } catch {
      // Roadmap is non-critical; keep it silent on failure.
    } finally {
      setLoadingRoadmap(false);
    }
  }, []);

  useEffect(() => {
    void refreshRoadmap();
  }, [refreshRoadmap]);

  const onSyncRoadmap = async () => {
    setSyncingRoadmap(true);
    setError(false);
    try {
      setRoadmap(await syncRoadmap());
    } catch {
      setError(true);
    } finally {
      setSyncingRoadmap(false);
    }
  };

  const refreshFocus = useCallback(async () => {
    try {
      setFocusValue(await getFocus());
    } catch {
      // Focus is non-critical; keep it silent on failure.
    }
  }, []);

  useEffect(() => {
    void refreshFocus();
  }, [refreshFocus]);

  const applyFocus = async (value: string) => {
    setSettingFocus(true);
    setError(false);
    try {
      setFocusValue(await setFocus(value));
      setFocusInput('');
      setSuggestedFocus(null);
    } catch {
      setError(true);
    } finally {
      setSettingFocus(false);
    }
  };

  const onSetFocus = async () => {
    const text = focusInput.trim();
    if (!text) return;
    await applyFocus(text);
  };

  const onSuggestFocus = async () => {
    setLoadingFocus(true);
    setError(false);
    try {
      setSuggestedFocus(await suggestFocus());
    } catch {
      setError(true);
    } finally {
      setLoadingFocus(false);
    }
  };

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

  const onSuggestStory = async () => {
    setLoadingStory(true);
    setError(false);
    setSuggestedStory(null);
    setAddedStory(null);
    try {
      setSuggestedStory(await suggestStory());
    } catch {
      setError(true);
    } finally {
      setLoadingStory(false);
    }
  };

  const onAddStory = async () => {
    if (!suggestedStory || !suggestedStory.title) return;
    setAddingStory(true);
    setError(false);
    try {
      const created = await createStory(
        suggestedStory.title,
        suggestedStory.description,
        suggestedStory.priority ?? undefined
      );
      setAddedStory({ identifier: created.identifier, title: suggestedStory.title });
      setSuggestedStory(null);
      await refreshBacklog();
    } catch {
      setError(true);
    } finally {
      setAddingStory(false);
    }
  };

  const onDecide = async (item: ImprovementItem, decision: 'approved' | 'denied' | 'postponed') => {
    setDeciding(item.title);
    setError(false);
    try {
      const result = await decide(
        item.title,
        decision,
        item.description,
        item.priority ?? undefined
      );
      setDecisions((prev) => ({ ...prev, [item.title]: result }));
    } catch {
      setError(true);
    } finally {
      setDeciding(null);
    }
  };

  const onNextDecide = async (p: NextSuggestion, decision: 'pick' | 'later') => {
    setNextDeciding(p.identifier);
    setError(false);
    try {
      const result = await decideNextStory(p.identifier, p.title, decision);
      setNextDecisions((prev) => ({ ...prev, [p.identifier]: result }));
    } catch {
      setError(true);
    } finally {
      setNextDeciding(null);
    }
  };

  const onEnhance = async (identifier: string) => {
    const inst = enhanceInput.trim();
    if (!inst) return;
    setEnhancing(identifier);
    setError(false);
    try {
      await enhanceStory(identifier, inst);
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

  const onCreateFromInput = async () => {
    const text = ideaInput.trim();
    if (!text) return;
    setCreating(true);
    setError(false);
    try {
      const story = await createStoryFromInput(text);
      setCreatedStory(story);
      setIdeaInput('');
      await refreshBacklog();
    } catch {
      setError(true);
    } finally {
      setCreating(false);
    }
  };

  const filteredBacklog = backlog.filter((item) => {
    const done = DONE_STATES.has(item.state ?? '');
    if (backlogFilter === 'active' && done) return false;
    if (backlogFilter === 'todo' && item.state !== 'Todo') return false;
    if (backlogFilter === 'done' && !done) return false;
    if (priorityFilter !== 'all' && item.priority !== priorityFilter) return false;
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

      <Card className="mt-6">
        <div className="flex items-center justify-between">
          <h3 className="flex items-center gap-2 text-sm font-semibold">
            <Target aria-hidden className="h-4 w-4 text-primary" />
            Focus
          </h3>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void onSuggestFocus()}
            disabled={loadingFocus}
          >
            <Sparkles aria-hidden className="h-3.5 w-3.5" />
            {loadingFocus ? 'Thinking…' : 'Suggest'}
          </Button>
        </div>
        {focus ? (
          <div className="mt-2 flex items-center justify-between gap-2">
            <p className="text-sm">
              <span className="font-medium text-foreground">{focus}</span>{' '}
              <span className="text-muted">— current focus</span>
            </p>
            <Button
              variant="ghost"
              size="sm"
              className="text-danger"
              onClick={() => void applyFocus('')}
              disabled={settingFocus}
            >
              {settingFocus ? 'Clearing…' : 'Clear'}
            </Button>
          </div>
        ) : (
          <p className="mt-2 text-xs text-muted">
            No focus set — the PO suggests across the whole backlog.
          </p>
        )}
        <div className="mt-3 flex items-center gap-2">
          <ClearableInput
            value={focusInput}
            onChange={setFocusInput}
            onKeyDown={(e) => {
              if (e.key === 'Enter') void onSetFocus();
            }}
            placeholder="e.g. Backup hardening, Admin PWA, vimalmenon.com"
            className="px-3 py-2"
          />
          <Button
            variant="primary"
            onClick={() => void onSetFocus()}
            disabled={settingFocus || !focusInput.trim()}
          >
            {settingFocus ? 'Setting…' : 'Set focus'}
          </Button>
        </div>
        {suggestedFocus && (
          <div className="mt-3 rounded border border-border bg-surface-muted p-3">
            <p className="text-sm font-medium text-foreground">{suggestedFocus.focus}</p>
            {suggestedFocus.reasoning && (
              <p className="mt-1 text-xs text-muted">{suggestedFocus.reasoning}</p>
            )}
            <Button
              variant="primary"
              size="sm"
              className="mt-2"
              onClick={() => void applyFocus(suggestedFocus.focus)}
              disabled={settingFocus}
            >
              Apply this focus
            </Button>
          </div>
        )}
      </Card>

      <Card className="mt-6">
        <div className="flex items-center justify-between">
          <h3 className="flex items-center gap-2 text-sm font-semibold">
            <Map aria-hidden className="h-4 w-4 text-primary" />
            Roadmap
          </h3>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void onSyncRoadmap()}
            disabled={syncingRoadmap}
          >
            <RefreshCw aria-hidden className="h-3.5 w-3.5" />
            {syncingRoadmap ? 'Syncing…' : 'Sync to wiki'}
          </Button>
        </div>
        {loadingRoadmap ? (
          <Skeleton rows={5} />
        ) : roadmap ? (
          <div className="mt-4 space-y-4">
            {roadmap.epics.map((epic) => (
              <div key={epic.identifier}>
                <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                  {epic.title} <span className="font-normal normal-case">({epic.identifier})</span>
                </p>
                <ul className="mt-1 space-y-1">
                  {epic.stories.map((s) => (
                    <li key={s.identifier} className="flex items-center gap-2 text-sm">
                      <span className="font-medium text-foreground">{s.identifier}</span>
                      <span className="min-w-0 truncate text-foreground">{s.title}</span>
                      {s.priority !== null && (
                        <Badge tone={PRIORITY_TONE[s.priority] ?? 'neutral'}>
                          {priorityLabel(s.priority)}
                        </Badge>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
            {roadmap.orphans.length > 0 && (
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                  Unparented
                </p>
                <ul className="mt-1 space-y-1">
                  {roadmap.orphans.map((s) => (
                    <li key={s.identifier} className="flex items-center gap-2 text-sm">
                      <span className="font-medium text-foreground">{s.identifier}</span>
                      <span className="min-w-0 truncate text-foreground">{s.title}</span>
                      {s.priority !== null && (
                        <Badge tone={PRIORITY_TONE[s.priority] ?? 'neutral'}>
                          {priorityLabel(s.priority)}
                        </Badge>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        ) : (
          <EmptyNote>No roadmap yet — click &quot;Sync to wiki&quot; to generate it.</EmptyNote>
        )}
      </Card>

      <Card className="mt-6">
        <h3 className="flex items-center gap-2 text-sm font-semibold">
          <Wand2 aria-hidden className="h-4 w-4 text-primary" />
          Tell the product owner
        </h3>
        <p className="mt-1 text-xs text-muted">
          Describe a feature or fix in your own words — the AI drafts a story and files it in
          Linear.
        </p>
        <div className="mt-3 flex items-center gap-2">
          <ClearableInput
            value={ideaInput}
            onChange={setIdeaInput}
            onKeyDown={(e) => {
              if (e.key === 'Enter') void onCreateFromInput();
            }}
            placeholder="e.g. Add dark mode to the admin dashboard"
            className="px-3 py-2"
          />
          <Button
            variant="primary"
            onClick={() => void onCreateFromInput()}
            disabled={creating || !ideaInput.trim()}
          >
            {creating ? 'Drafting…' : 'Create story'}
          </Button>
        </div>
        {createdStory && (
          <p className="mt-3 text-sm text-foreground">
            Created <span className="font-medium">{createdStory.identifier}</span> —{' '}
            {createdStory.title}{' '}
            <Badge tone={PRIORITY_TONE[createdStory.priority ?? 4] ?? 'neutral'}>
              {priorityLabel(createdStory.priority)}
            </Badge>
          </p>
        )}
      </Card>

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
        <Button variant="outline" onClick={() => void onSuggestStory()} disabled={loadingStory}>
          <Wand2 aria-hidden className="h-4 w-4" />
          {loadingStory ? 'Thinking…' : 'Propose Story'}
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
              {picks.map((p) => {
                const d = nextDecisions[p.identifier];
                return (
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
                    <div className="flex shrink-0 items-center gap-2">
                      <Badge tone={PRIORITY_TONE[p.priority ?? 4] ?? 'neutral'}>
                        {priorityLabel(p.priority)}
                      </Badge>
                      {d ? (
                        <Badge tone={d.decision === 'pick' ? 'success' : 'warning'}>
                          {d.decision === 'pick' ? '✓ Picked' : '⏸ Later'}
                        </Badge>
                      ) : (
                        <>
                          <Button
                            variant="primary"
                            size="sm"
                            onClick={() => void onNextDecide(p, 'pick')}
                            disabled={nextDeciding === p.identifier}
                          >
                            {nextDeciding === p.identifier ? '…' : 'Pick this now'}
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => void onNextDecide(p, 'later')}
                            disabled={nextDeciding === p.identifier}
                          >
                            For later
                          </Button>
                        </>
                      )}
                    </div>
                  </li>
                );
              })}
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
                const d = decisions[item.title];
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
                      <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
                        {item.priority !== null && (
                          <Badge tone={PRIORITY_TONE[item.priority] ?? 'neutral'}>
                            {priorityLabel(item.priority)}
                          </Badge>
                        )}
                        {d ? (
                          <Badge
                            tone={
                              d.decision === 'approved'
                                ? 'success'
                                : d.decision === 'denied'
                                  ? 'danger'
                                  : 'warning'
                            }
                          >
                            {d.decision === 'approved'
                              ? `✓ ${d.identifier}`
                              : d.decision === 'denied'
                                ? '✗ Denied'
                                : '⏸ Later'}
                          </Badge>
                        ) : (
                          <>
                            <Button
                              variant="primary"
                              size="sm"
                              onClick={() => void onDecide(item, 'approved')}
                              disabled={deciding === item.title}
                            >
                              {deciding === item.title ? '…' : 'Approve'}
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => void onDecide(item, 'postponed')}
                              disabled={deciding === item.title}
                            >
                              Later
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => void onDecide(item, 'denied')}
                              disabled={deciding === item.title}
                            >
                              Deny
                            </Button>
                          </>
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

      {(suggestedStory || loadingStory || addedStory) && (
        <Card className="mt-6">
          <h3 className="flex items-center gap-2 text-sm font-semibold">
            <Sparkles aria-hidden className="h-4 w-4 text-primary" />
            Proposed story
          </h3>
          {loadingStory ? (
            <Skeleton rows={3} />
          ) : addedStory ? (
            <p className="mt-2 text-sm text-foreground">
              Added <span className="font-medium">{addedStory.identifier}</span> —{' '}
              {addedStory.title}
            </p>
          ) : suggestedStory ? (
            <div className="mt-2">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-medium text-foreground">{suggestedStory.title}</p>
                {suggestedStory.priority !== null && (
                  <Badge tone={PRIORITY_TONE[suggestedStory.priority] ?? 'neutral'}>
                    {priorityLabel(suggestedStory.priority)}
                  </Badge>
                )}
              </div>
              {suggestedStory.description && (
                <p className="mt-1 whitespace-pre-wrap text-xs text-muted">
                  {suggestedStory.description}
                </p>
              )}
              <div className="mt-3 flex gap-2">
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => void onAddStory()}
                  disabled={addingStory}
                >
                  {addingStory ? 'Adding…' : 'Add to board'}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setSuggestedStory(null)}
                  disabled={addingStory}
                >
                  Discard
                </Button>
              </div>
            </div>
          ) : null}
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
            {PRIORITY_FILTERS.map((f) => (
              <button
                key={String(f.value)}
                type="button"
                onClick={() => setPriorityFilter(f.value)}
                className={`rounded px-3 py-1.5 text-sm font-medium transition-colors ${
                  priorityFilter === f.value
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted hover:text-foreground'
                }`}
              >
                {f.label}
              </button>
            ))}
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
            {filteredBacklog.map((item) => {
              const expanded = expandedId === item.identifier;
              return (
                <li
                  key={item.identifier}
                  className="rounded border border-border bg-surface px-3 py-2"
                >
                  <button
                    type="button"
                    onClick={() => setExpandedId(expanded ? null : item.identifier)}
                    className="flex w-full items-center justify-between gap-3 text-left"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-foreground">
                        {item.identifier} — {item.title}
                      </p>
                      {item.state && <p className="text-[11px] text-muted">{item.state}</p>}
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      {item.priority !== null && (
                        <Badge tone={PRIORITY_TONE[item.priority] ?? 'neutral'}>
                          {priorityLabel(item.priority)}
                        </Badge>
                      )}
                    </div>
                  </button>
                  {expanded && (
                    <div className="mt-3 border-t border-border pt-3">
                      {item.description && (
                        <p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground">
                          {item.description}
                        </p>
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
                          onChange={(e) =>
                            void onPriorityChange(item.identifier, Number(e.target.value))
                          }
                          disabled={updatingPriority === item.identifier}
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
                      {item.state !== 'Todo' && !DONE_STATES.has(item.state ?? '') && (
                        <div className="mt-3">
                          <Button
                            variant="primary"
                            size="sm"
                            onClick={() => void onPickStory(item.identifier)}
                            disabled={retiring === item.identifier || enhancing === item.identifier}
                          >
                            {retiring === item.identifier ? 'Picking…' : 'Pick this now'}
                          </Button>
                        </div>
                      )}
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <ClearableInput
                          value={enhanceInput}
                          onChange={setEnhanceInput}
                          placeholder="Enhance this story (e.g. add acceptance criteria)"
                          className="px-3 py-2"
                        />
                        <Button
                          variant="outline"
                          size="sm"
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
                          onClick={() => void onCancelStory(item.identifier)}
                          disabled={retiring === item.identifier || enhancing === item.identifier}
                        >
                          {retiring === item.identifier ? 'Canceling…' : 'No longer required'}
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-danger"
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
