import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import {
  ChevronDown,
  Lightbulb,
  ScrollText,
  Sparkles,
  Target,
  TrendingUp,
  Wand2,
} from 'lucide-react';
import {
  createStory,
  createStoryFromInput,
  decide,
  decideNextStory,
  getFocus,
  getPoDigest,
  setFocus,
  suggestFocus,
  suggestImprovements,
  suggestNext,
  suggestStory,
} from '../lib/helios';
import { DEFAULT_STORY_PROFILE, PROFILE_OPTIONS } from '../lib/po';
import type {
  CreatedStory,
  FocusSuggestion,
  ImprovementItem,
  NextSuggestion,
  PoDigest,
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
  StoriesNav,
  ReadinessIndicator,
  Skeleton,
  StoryRow,
  Textarea,
  Select,
  Tabs,
} from '../components/ui';
import { PRIORITY_TONE, priorityLabel } from '../lib/po';
import {
  derivePrerequisiteState,
  prerequisiteReason,
  usePrerequisiteReadiness,
} from '../lib/prerequisiteReadiness';
import { useStoryFeatures } from '../lib/storyFeatures';
import { useProductOwnerData } from '../context/ProductOwnerDataContext';
import FocusManagement from '../components/FocusManagement';
import StoryLinterPanel from '../components/StoryLinterPanel';

type PoTool = 'next' | 'improvements' | 'digest' | 'story';

export default function CreateStoryPage() {
  const location = useLocation();
  const focusPanelRef = useRef<HTMLElement | null>(null);
  const [activeTool, setActiveTool] = useState<PoTool>('next');
  const [focus, setFocusValue] = useState<string | null>(null);
  const [focusInput, setFocusInput] = useState('');
  const [settingFocus, setSettingFocus] = useState(false);
  const [suggestedFocus, setSuggestedFocus] = useState<FocusSuggestion | null>(null);
  const [loadingFocus, setLoadingFocus] = useState(false);
  const [recommendation, setRecommendation] = useState('');
  const [picks, setPicks] = useState<NextSuggestion[]>([]);
  const [pickReason, setPickReason] = useState('');
  const [pickReasonExpanded, setPickReasonExpanded] = useState(false);
  const [improvements, setImprovements] = useState<ImprovementItem[]>([]);
  const [digest, setDigest] = useState<PoDigest | null>(null);
  const [decisions, setDecisions] = useState<
    Record<string, { decision: string; identifier: string | null }>
  >({});
  const [deciding, setDeciding] = useState<string | null>(null);
  const [nextDecisions, setNextDecisions] = useState<
    Record<string, { decision: string; identifier: string | null }>
  >({});
  const [nextDeciding, setNextDeciding] = useState<string | null>(null);
  const [loadingNext, setLoadingNext] = useState(false);
  const [loadingImprovements, setLoadingImprovements] = useState(false);
  const [loadingDigest, setLoadingDigest] = useState(false);
  const [ideaInput, setIdeaInput] = useState('');
  const [creating, setCreating] = useState(false);
  const [createdStory, setCreatedStory] = useState<CreatedStory | null>(null);
  const [suggestedStory, setSuggestedStory] = useState<StoryDraft | null>(null);
  const [loadingStory, setLoadingStory] = useState(false);
  const [addingStory, setAddingStory] = useState(false);
  const [acceptanceCriteria, setAcceptanceCriteria] = useState('');
  const [profile, setProfile] = useState(DEFAULT_STORY_PROFILE);
  const [draftDescription, setDraftDescription] = useState('');
  const [addedStory, setAddedStory] = useState<{ identifier: string; title: string } | null>(null);
  const [error, setError] = useState(false);
  const { featureFor } = useStoryFeatures();
  const { backlog, loadingBacklog, error: backlogError, refreshBacklog } = useProductOwnerData();
  const { map: readinessMap } = usePrerequisiteReadiness();

  const refreshFocus = useCallback(async () => {
    try {
      setFocusValue(await getFocus());
    } catch {
      // Focus is non-critical; keep it silent on initial load.
    }
  }, []);

  const refreshNext = useCallback(async () => {
    setLoadingNext(true);
    setError(false);
    try {
      const result = await suggestNext();
      setRecommendation(result.recommendation);
      setPicks(result.backlog ?? []);
      setPickReason(result.pick_reason?.trim() ?? '');
      setPickReasonExpanded(false);
    } catch {
      setError(true);
    } finally {
      setLoadingNext(false);
    }
  }, []);

  useEffect(() => {
    void refreshFocus();
    void refreshNext();
  }, [refreshFocus, refreshNext]);

  useEffect(() => {
    if (location.hash !== '#focus') return;
    const panel = focusPanelRef.current;
    if (!panel) return;
    if (typeof panel.scrollIntoView === 'function') panel.scrollIntoView({ block: 'start' });
  }, [location.hash]);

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
    await Promise.all([refreshNext(), refreshBacklog()]);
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

  const onRunDigest = async () => {
    setLoadingDigest(true);
    setError(false);
    try {
      setDigest(await getPoDigest());
    } catch {
      setError(true);
    } finally {
      setLoadingDigest(false);
    }
  };

  const onSuggestStory = async () => {
    setLoadingStory(true);
    setError(false);
    setSuggestedStory(null);
    setAddedStory(null);
    try {
      const result = await suggestStory();
      setSuggestedStory(result);
      setDraftDescription(result.description ?? '');
    } catch {
      setError(true);
    } finally {
      setLoadingStory(false);
    }
  };

  const onToolChange = (tool: PoTool) => {
    setActiveTool(tool);
    if (tool === 'next') void onSuggestNext();
    if (tool === 'improvements') void onSuggestImprovements();
    if (tool === 'digest') void onRunDigest();
    if (tool === 'story') void onSuggestStory();
  };

  const retryActiveTool = () => {
    if (activeTool === 'next') void onSuggestNext();
    else if (activeTool === 'improvements') void onSuggestImprovements();
    else if (activeTool === 'digest') void onRunDigest();
    else if (activeTool === 'story') void onSuggestStory();
  };

  const onAddStory = async () => {
    if (!suggestedStory || !suggestedStory.title) return;
    setAddingStory(true);
    setError(false);
    try {
      const created = await createStory(
        suggestedStory.title,
        draftDescription,
        suggestedStory.priority ?? undefined,
        acceptanceCriteria.trim(),
        profile
      );
      setAddedStory({ identifier: created.identifier, title: suggestedStory.title });
      setSuggestedStory(null);
      setDraftDescription('');
      setAcceptanceCriteria('');
      setProfile(DEFAULT_STORY_PROFILE);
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
      setDecisions((previous) => ({ ...previous, [item.title]: result }));
    } catch {
      setError(true);
    } finally {
      setDeciding(null);
    }
  };

  const onNextDecide = async (item: NextSuggestion, decision: 'pick' | 'later') => {
    setNextDeciding(item.identifier);
    setError(false);
    try {
      const result = await decideNextStory(item.identifier, item.title, decision);
      setNextDecisions((previous) => ({ ...previous, [item.identifier]: result }));
    } catch {
      setError(true);
    } finally {
      setNextDeciding(null);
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
    } catch {
      setError(true);
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="mx-auto w-full">
      <StoriesNav />
      <PageHeader
        title="Create Story"
        description="Create stories and ask the AI product owner what to build or improve next."
      />

      {error && (
        <ErrorNote onRetry={retryActiveTool}>Could not reach the product-owner backend.</ErrorNote>
      )}

      <section
        id="focus"
        ref={focusPanelRef}
        tabIndex={-1}
        aria-labelledby="focus-areas-heading"
        className="mt-6 w-full max-w-full min-w-0 scroll-mt-20 space-y-3"
      >
        <h2 id="focus-areas-heading" className="text-base font-semibold text-foreground">
          Focus areas
        </h2>
        <Card>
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
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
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
          <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
            <ClearableInput
              value={focusInput}
              onChange={setFocusInput}
              onKeyDown={(e) => {
                if (e.key === 'Enter') void onSetFocus();
              }}
              placeholder="e.g. Backup hardening, Admin PWA, vimalmenon.com"
              aria-label="Product owner focus"
              className="px-3 py-2"
            />
            <Button
              variant="primary"
              className="w-full sm:w-auto"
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
        <FocusManagement />
      </section>

      <Card className="mt-6">
        <h3 className="flex items-center gap-2 text-sm font-semibold">
          <Wand2 aria-hidden className="h-4 w-4 text-primary" />
          Tell the product owner
        </h3>
        <p className="mt-1 text-xs text-muted">
          Describe a feature or fix in your own words — the AI drafts a story and files it in
          Linear.
        </p>
        <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-start">
          <Textarea
            value={ideaInput}
            onChange={setIdeaInput}
            placeholder="e.g. Add dark mode to the admin dashboard"
            aria-label="Story idea"
            className="px-3 py-2"
          />
          <Button
            variant="primary"
            className="w-full sm:w-auto"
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

      <Tabs
        aria-label="Product owner tools"
        options={[
          { value: 'next', label: 'Next story', icon: Sparkles },
          { value: 'improvements', label: 'Improvements', icon: Lightbulb },
          { value: 'digest', label: 'Digest', icon: ScrollText },
          { value: 'story', label: 'Proposed story', icon: Wand2 },
        ]}
        value={activeTool}
        onValueChange={onToolChange}
        grow
        gridMobile
        className="mt-6 gap-1 rounded-card border border-border bg-surface p-1 [&>*]:whitespace-nowrap sm:w-fit"
      />

      {activeTool === 'next' && (
        <Card className="mt-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-sm font-semibold">
              <TrendingUp aria-hidden className="h-4 w-4 text-primary" />
              What to focus next
            </h3>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void onSuggestNext()}
              disabled={loadingNext}
            >
              {loadingNext ? 'Thinking…' : 'Refresh suggestion'}
            </Button>
          </div>
          {loadingNext ? (
            <Skeleton rows={2} />
          ) : recommendation ? (
            <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed text-foreground">
              {recommendation}
            </p>
          ) : (
            <EmptyNote>No next-story recommendation is available.</EmptyNote>
          )}
          {backlogError && picks.length > 0 && (
            <ErrorNote onRetry={() => void refreshBacklog()}>
              Backlog data may be out of date. Some story details may be unavailable.
            </ErrorNote>
          )}
          {picks.length > 0 && (
            <ul className="mt-4 space-y-2">
              {picks.map((item, index) => {
                const decision = nextDecisions[item.identifier];
                const backlogItem = backlog.find((story) => story.identifier === item.identifier);
                const readiness = readinessMap.get(item.identifier);
                return (
                  <li
                    key={item.identifier}
                    className="rounded border border-border bg-surface px-3 py-2"
                  >
                    <StoryRow
                      identifier={item.identifier}
                      title={item.title}
                      description={backlogItem?.description}
                      state={backlogItem?.state}
                      priority={backlogItem ? backlogItem.priority : item.priority}
                      labels={backlogItem?.labels}
                      createdAt={backlogItem?.created_at}
                      startedAt={backlogItem?.started_at}
                      completedAt={backlogItem?.completed_at}
                      agent={
                        backlogItem?.finished_by_agent ?? backlogItem?.picked_by_agent ?? item.agent
                      }
                      epic={item.epic}
                      category={featureFor(item.identifier)}
                      left={
                        <Badge tone={index === 0 ? 'primary' : 'neutral'}>
                          #{index + 1}
                          {index === 0 ? ' next' : ''}
                        </Badge>
                      }
                    />
                    {index === 0 && !loadingNext && pickReason && (
                      <>
                        <button
                          type="button"
                          aria-label={`${pickReasonExpanded ? 'Hide' : 'Show'} full pick reasoning: Why this pick: ${pickReason}`}
                          aria-expanded={pickReasonExpanded}
                          aria-controls={`pick-reason-${item.identifier}`}
                          title={recommendation || pickReason}
                          className="flex min-h-11 w-full min-w-0 max-w-full flex-col gap-1 px-1 py-1 text-left text-sm leading-relaxed text-muted hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:flex-row sm:items-center sm:justify-between"
                          onClick={() => setPickReasonExpanded((expanded) => !expanded)}
                        >
                          <span className="min-w-0 max-w-full break-words line-clamp-1">
                            <span className="font-medium text-foreground">Why this pick:</span>{' '}
                            {pickReason}
                          </span>
                          <ChevronDown
                            aria-hidden
                            className={`h-4 w-4 shrink-0 transition-transform ${pickReasonExpanded ? 'rotate-180' : ''}`}
                          />
                        </button>
                        {pickReasonExpanded && (
                          <div
                            id={`pick-reason-${item.identifier}`}
                            role="region"
                            aria-label="Full pick reasoning"
                            className="mt-1 min-w-0 max-w-full break-words border-t border-border pt-2 text-sm leading-relaxed text-foreground"
                          >
                            <p className="break-words whitespace-pre-wrap">
                              {recommendation || pickReason}
                            </p>
                          </div>
                        )}
                      </>
                    )}
                    <ReadinessIndicator
                      state={derivePrerequisiteState(readiness)}
                      reason={prerequisiteReason(readiness)}
                    />
                    {!backlogItem && !loadingBacklog && !backlogError && (
                      <p className="mt-1 text-sm text-muted">Backlog details unavailable.</p>
                    )}
                    <div className="mt-2 flex flex-col justify-end gap-2 sm:flex-row">
                      {decision ? (
                        <Badge tone={decision.decision === 'pick' ? 'success' : 'warning'}>
                          {decision.decision === 'pick' ? '✓ Picked' : '⏸ Later'}
                        </Badge>
                      ) : (
                        <>
                          <Button
                            variant="primary"
                            size="sm"
                            className="w-full sm:w-auto"
                            onClick={() => void onNextDecide(item, 'pick')}
                            disabled={nextDeciding === item.identifier}
                          >
                            {nextDeciding === item.identifier ? '…' : 'Pick this now'}
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="w-full sm:w-auto"
                            onClick={() => void onNextDecide(item, 'later')}
                            disabled={nextDeciding === item.identifier}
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

      {activeTool === 'improvements' && (
        <Card className="mt-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-sm font-semibold">
              <Lightbulb aria-hidden className="h-4 w-4 text-accent" />
              Proposed improvements
            </h3>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void onSuggestImprovements()}
              disabled={loadingImprovements}
            >
              {loadingImprovements ? 'Thinking…' : 'Regenerate'}
            </Button>
          </div>
          {loadingImprovements ? (
            <Skeleton rows={3} />
          ) : improvements.length > 0 ? (
            <ul className="mt-3 space-y-2">
              {improvements.map((item) => {
                const decision = decisions[item.title];
                return (
                  <li
                    key={item.title}
                    className="rounded border border-border bg-surface-muted p-3"
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-foreground">{item.title}</p>
                        {item.description && (
                          <p className="mt-0.5 text-xs text-muted">{item.description}</p>
                        )}
                      </div>
                      <div className="flex flex-col gap-2 sm:flex-row sm:shrink-0 sm:flex-wrap sm:items-center sm:justify-end">
                        {item.priority !== null && (
                          <Badge tone={PRIORITY_TONE[item.priority] ?? 'neutral'}>
                            {priorityLabel(item.priority)}
                          </Badge>
                        )}
                        {decision ? (
                          <Badge
                            tone={
                              decision.decision === 'approved'
                                ? 'success'
                                : decision.decision === 'denied'
                                  ? 'danger'
                                  : 'warning'
                            }
                          >
                            {decision.decision === 'approved'
                              ? `✓ ${decision.identifier}`
                              : decision.decision === 'denied'
                                ? '✗ Denied'
                                : '⏸ Later'}
                          </Badge>
                        ) : (
                          <>
                            <Button
                              variant="primary"
                              size="sm"
                              className="w-full sm:w-auto"
                              onClick={() => void onDecide(item, 'approved')}
                              disabled={deciding === item.title}
                            >
                              {deciding === item.title ? '…' : 'Approve'}
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              className="w-full sm:w-auto"
                              onClick={() => void onDecide(item, 'postponed')}
                              disabled={deciding === item.title}
                            >
                              Later
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="w-full sm:w-auto"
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
          ) : (
            <EmptyNote>No improvement proposals are available.</EmptyNote>
          )}
        </Card>
      )}

      {activeTool === 'digest' && (
        <Card className="mt-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-sm font-semibold">
              <ScrollText aria-hidden className="h-4 w-4 text-primary" />
              Digest
            </h3>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void onRunDigest()}
              disabled={loadingDigest}
            >
              {loadingDigest ? 'Digesting…' : 'Refresh digest'}
            </Button>
          </div>
          {loadingDigest && !digest ? (
            <Skeleton rows={4} />
          ) : digest ? (
            <div className="mt-3 space-y-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">
                  What&apos;s next
                </p>
                <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-relaxed text-foreground">
                  {digest.next}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">
                  Proposed improvements
                </p>
                <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-relaxed text-foreground">
                  {digest.improvements}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">
                  Wiki drift
                </p>
                <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-relaxed text-foreground">
                  {digest.drift}
                </p>
              </div>
            </div>
          ) : (
            <EmptyNote>No digest has been generated yet.</EmptyNote>
          )}
        </Card>
      )}

      {activeTool === 'story' && (
        <Card className="mt-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-sm font-semibold">
              <Sparkles aria-hidden className="h-4 w-4 text-primary" />
              Proposed story
            </h3>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void onSuggestStory()}
              disabled={loadingStory}
            >
              {loadingStory ? 'Thinking…' : 'Regenerate'}
            </Button>
          </div>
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
              <label
                htmlFor="story-draft-description"
                className="mt-3 block text-xs font-medium text-muted"
              >
                Story draft (template sections)
                <textarea
                  id="story-draft-description"
                  value={draftDescription}
                  onChange={(event) => setDraftDescription(event.target.value)}
                  rows={10}
                  placeholder={
                    '## 1. Context\n...\n## 2. Acceptance Criteria\n...\n## 3. Test Plan\n...\n## 4. Definition of Done\n...\n## 5. Dependencies\n...'
                  }
                  className="mt-1 w-full min-w-0 rounded border border-border bg-surface px-3 py-2 text-sm text-foreground placeholder:text-muted focus:border-primary focus:outline-none"
                />
              </label>
              <label
                htmlFor="acceptance-criteria"
                className="mt-3 block text-xs font-medium text-muted"
              >
                Acceptance criteria (optional)
              </label>
              <textarea
                id="acceptance-criteria"
                value={acceptanceCriteria}
                onChange={(event) => setAcceptanceCriteria(event.target.value)}
                placeholder="What must be true for this story to be complete?"
                rows={3}
                className="mt-1 w-full rounded border border-border bg-surface px-3 py-2 text-sm text-foreground placeholder:text-muted focus:border-primary focus:outline-none"
              />
              <span className="mt-3 block text-xs font-medium text-muted">Profile</span>
              <Select
                aria-label="Story profile"
                value={profile}
                onChange={setProfile}
                options={PROFILE_OPTIONS}
                className="mt-1 w-full"
              />
              <StoryLinterPanel
                className="mt-4"
                draft={{
                  title: suggestedStory.title,
                  description: draftDescription,
                  acceptanceCriteria,
                }}
              />
              <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                <Button
                  variant="primary"
                  size="sm"
                  className="w-full sm:w-auto"
                  onClick={() => void onAddStory()}
                  disabled={addingStory}
                >
                  {addingStory ? 'Adding…' : 'Add to board'}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="w-full sm:w-auto"
                  onClick={() => setSuggestedStory(null)}
                  disabled={addingStory}
                >
                  Discard
                </Button>
              </div>
            </div>
          ) : (
            <EmptyNote>No story proposal is available.</EmptyNote>
          )}
        </Card>
      )}
    </div>
  );
}
