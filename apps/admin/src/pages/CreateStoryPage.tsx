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
import { useOptionalActiveProfile } from '../lib/activeProfile';
import {
  createStory,
  createStoryFromInput,
  checkDuplicateStories,
  decide,
  decideNextStory,
  formatDate,
  getFocus,
  getPoDigest,
  getStoryTemplateAnalytics,
  getStoryTemplates,
  getStoryTemplateVersions,
  recordStoryTemplateEdits,
  setFocus,
  suggestFocus,
  suggestImprovements,
  suggestNext,
  suggestStory,
} from '../lib/helios';
import { DEFAULT_STORY_PROFILE, PROFILE_OPTIONS } from '../lib/po';
import { profileLabel } from '../lib/profileLabels';
import type {
  CreatedStory,
  DuplicateSuggestion,
  FocusSuggestion,
  ImprovementItem,
  NextSuggestion,
  PoDigest,
  StoryDraft,
  StoryTemplate,
  StoryTemplateAnalyticsResponse,
  StoryTemplateVersionSnapshot,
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
  const activeProfileContext = useOptionalActiveProfile();
  const activeDefaultProfile = activeProfileContext?.activeProfile || DEFAULT_STORY_PROFILE;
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
  const profileTouchedRef = useRef(false);
  const profileOptions = [
    ...new Set([...PROFILE_OPTIONS.map(({ value }) => value), activeDefaultProfile, profile]),
  ].map((value) => ({ value, label: profileLabel(value, activeProfileContext?.profiles) }));
  useEffect(() => {
    if (!profileTouchedRef.current) setProfile(activeDefaultProfile);
  }, [activeDefaultProfile]);

  const changeProfile = (value: string) => {
    profileTouchedRef.current = true;
    setProfile(value);
  };
  const [draftDescription, setDraftDescription] = useState('');
  const [addedStory, setAddedStory] = useState<{ identifier: string; title: string } | null>(null);
  const [templates, setTemplates] = useState<StoryTemplate[]>([]);
  const [selectedTemplateId, setSelectedTemplateId] = useState('default');
  const [templateAnalytics, setTemplateAnalytics] = useState<StoryTemplateAnalyticsResponse | null>(
    null
  );
  const [templateAnalyticsLoading, setTemplateAnalyticsLoading] = useState(false);
  const [templateAnalyticsLoaded, setTemplateAnalyticsLoaded] = useState(false);
  const analyticsRequest = useRef(0);
  const [versionsByTemplate, setVersionsByTemplate] = useState<
    Record<string, StoryTemplateVersionSnapshot[]>
  >({});
  const [expandedVersions, setExpandedVersions] = useState<string | null>(null);
  const [versionsLoading, setVersionsLoading] = useState<string | null>(null);
  const [versionsError, setVersionsError] = useState<string | null>(null);
  const [error, setError] = useState(false);
  const [duplicates, setDuplicates] = useState<DuplicateSuggestion[]>([]);
  const [checkingDuplicates, setCheckingDuplicates] = useState(false);
  const [duplicateWarningDismissed, setDuplicateWarningDismissed] = useState(false);
  const { featureFor } = useStoryFeatures();
  const { backlog, loadingBacklog, error: backlogError, refreshBacklog } = useProductOwnerData();
  const { map: readinessMap } = usePrerequisiteReadiness();
  const selectedTemplate = templates.find((template) => template.id === selectedTemplateId);
  const templateOptions = templates.length
    ? templates.map(({ id, name, version }) => ({ value: id, label: `${name} (v${version})` }))
    : [{ value: 'default', label: 'Default template' }];

  const refreshTemplateAnalytics = useCallback(async () => {
    const request = ++analyticsRequest.current;
    setTemplateAnalyticsLoading(true);
    try {
      const result = await getStoryTemplateAnalytics();
      if (
        request === analyticsRequest.current &&
        result &&
        'items' in result &&
        Array.isArray(result.items) &&
        result.totals
      ) {
        setTemplateAnalytics(result);
      }
    } catch {
      // Analytics is non-critical; keep the last result if refresh fails.
    } finally {
      if (request === analyticsRequest.current) {
        setTemplateAnalyticsLoaded(true);
        setTemplateAnalyticsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    let ignore = false;
    void getStoryTemplates()
      .then(({ items }) => {
        if (ignore || !Array.isArray(items)) return;
        setTemplates(items);
        setSelectedTemplateId((id) =>
          items.some((template) => template.id === id) ? id : (items[0]?.id ?? 'default')
        );
      })
      .catch(() => {
        // Keep the default template when the list is unavailable.
      });
    void refreshTemplateAnalytics();
    return () => {
      ignore = true;
      analyticsRequest.current += 1;
    };
  }, [refreshTemplateAnalytics]);

  // Check for duplicate stories when the suggested story title changes
  useEffect(() => {
    if (!suggestedStory?.title) {
      setDuplicates([]);
      return;
    }
    setCheckingDuplicates(true);
    setDuplicateWarningDismissed(false);
    checkDuplicateStories(suggestedStory.title, suggestedStory.description ?? '')
      .then((matches) => {
        setDuplicates(matches);
      })
      .catch(() => {
        // Duplicate check is non-critical; clear on error
        setDuplicates([]);
      })
      .finally(() => {
        setCheckingDuplicates(false);
      });
  }, [suggestedStory?.title, suggestedStory?.description]);

  const toggleTemplateVersions = async (templateId: string) => {
    const cached = Array.isArray(versionsByTemplate[templateId]);
    if (expandedVersions === templateId && cached) {
      setExpandedVersions(null);
      return;
    }
    setExpandedVersions(templateId);
    setVersionsError(null);
    if (cached) return;
    setVersionsLoading(templateId);
    try {
      const { items } = await getStoryTemplateVersions(templateId);
      setVersionsByTemplate((previous) => ({ ...previous, [templateId]: items }));
    } catch {
      setVersionsError('Could not load template versions. Try again.');
    } finally {
      setVersionsLoading(null);
    }
  };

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

  const resetStoryDraft = () => {
    setSuggestedStory(null);
    setDraftDescription('');
    setAcceptanceCriteria('');
    profileTouchedRef.current = false;
    setProfile(activeDefaultProfile);
  };

  const onSuggestStory = async () => {
    setLoadingStory(true);
    setError(false);
    resetStoryDraft();
    setAddedStory(null);
    try {
      const result = await suggestStory(selectedTemplateId);
      setSuggestedStory({ ...result, template_id: result.template_id ?? selectedTemplateId });
      setDraftDescription(result.description ?? '');
      void refreshTemplateAnalytics();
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
    const criteria = acceptanceCriteria.trim();
    const editedFields = [];
    if (draftDescription !== (suggestedStory.description ?? '')) editedFields.push('description');
    if (criteria) editedFields.push('acceptance_criteria');
    if (profile !== activeDefaultProfile) editedFields.push('profile');
    setAddingStory(true);
    setError(false);
    try {
      const created = await createStory(
        suggestedStory.title,
        draftDescription,
        suggestedStory.priority ?? undefined,
        criteria,
        profile
      );
      if (editedFields.length) {
        try {
          await recordStoryTemplateEdits(
            suggestedStory.template_id ?? selectedTemplateId,
            editedFields
          );
        } catch (error) {
          console.warn('Could not record story template edits', error);
        }
        void refreshTemplateAnalytics();
      }
      setAddedStory({ identifier: created.identifier, title: suggestedStory.title });
      resetStoryDraft();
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
      const story = await createStoryFromInput(text, profile, selectedTemplateId);
      setCreatedStory(story);
      setIdeaInput('');
      void refreshTemplateAnalytics();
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
        <h3 className="text-sm font-semibold">Story template</h3>
        <label htmlFor="story-template" className="mt-2 block text-xs font-medium text-muted">
          Template for generated stories
        </label>
        <Select
          id="story-template"
          aria-label="Story template"
          value={selectedTemplateId}
          onChange={setSelectedTemplateId}
          options={templateOptions}
          className="mt-1 w-full sm:w-auto"
        />
        {selectedTemplate && (
          <p className="mt-2 break-words text-xs text-muted">
            Version {selectedTemplate.version_id} · {selectedTemplate.history?.length ?? 0} prior
            version(s)
          </p>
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
        <Textarea
          value={ideaInput}
          onChange={setIdeaInput}
          placeholder="e.g. Add dark mode to the admin dashboard"
          aria-label="Story idea"
          className="mt-3 px-3 py-2"
        />
        <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-end">
          <div className="min-w-0 flex-1">
            <label htmlFor="new-story-profile" className="block text-xs font-medium text-muted">
              New story profile
            </label>
            <Select
              id="new-story-profile"
              aria-describedby="new-story-profile-label-note"
              value={profile}
              onChange={changeProfile}
              options={profileOptions}
              className="mt-1 w-full sm:w-auto"
            />
            <p id="new-story-profile-label-note" className="mt-1 break-words text-xs text-muted">
              New story gets the label profile:{profile}.
            </p>
          </div>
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
              disabled={loadingStory || addingStory}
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
                aria-describedby="story-profile-label-note"
                value={profile}
                onChange={changeProfile}
                options={profileOptions}
                className="mt-1 w-full"
              />
              <p id="story-profile-label-note" className="mt-1 break-words text-xs text-muted">
                This story will get the label profile:{profile}.
              </p>
              <StoryLinterPanel
                className="mt-4"
                draft={{
                  title: suggestedStory.title,
                  description: draftDescription,
                  acceptanceCriteria,
                }}
              />
              {duplicates.length > 0 && !duplicateWarningDismissed && (
                <div className="mt-4 rounded-lg border border-warning/50 bg-warning/10 p-3">
                  <div className="flex items-start gap-2">
                    <div className="flex-1">
                      <p className="text-sm font-semibold text-warning">
                        ⚠️ Possible duplicate{duplicates.length > 1 ? 's' : ''} detected
                      </p>
                      <p className="mt-1 text-xs text-muted">
                        Similar {duplicates.length === 1 ? 'story exists' : 'stories exist'} in the
                        backlog:
                      </p>
                      <ul className="mt-2 space-y-1">
                        {duplicates.slice(0, 3).map((dup) => (
                          <li key={dup.identifier} className="text-xs">
                            <a
                              href={dup.url ?? '#'}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="font-medium text-foreground hover:underline"
                            >
                              {dup.identifier}
                            </a>
                            <span className="text-muted"> — {dup.title}</span>
                            <span className="ml-2 text-xs text-muted">
                              ({Math.round(dup.similarity * 100)}% similar, {dup.reason})
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setDuplicateWarningDismissed(true)}
                      className="shrink-0"
                    >
                      Dismiss
                    </Button>
                  </div>
                </div>
              )}
              {checkingDuplicates && (
                <p className="mt-2 text-xs text-muted">Checking for duplicates…</p>
              )}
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
                  onClick={resetStoryDraft}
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

      <Card className="mt-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <h3 className="text-sm font-semibold">Story template analytics</h3>
          <Button
            variant="outline"
            size="sm"
            className="w-full sm:w-auto"
            onClick={() => void refreshTemplateAnalytics()}
            disabled={templateAnalyticsLoading}
          >
            {templateAnalyticsLoading ? 'Refreshing…' : 'Refresh'}
          </Button>
        </div>
        {!templateAnalyticsLoaded || (templateAnalyticsLoading && !templateAnalytics) ? (
          <Skeleton rows={2} />
        ) : templateAnalytics?.items.length ? (
          <>
            <p className="mt-2 text-sm text-muted">
              {templateAnalytics.totals.uses} total use(s) ·{' '}
              {templateAnalytics.totals.total_field_edits} field edit(s)
            </p>
            <ul className="mt-3 space-y-2">
              {templateAnalytics.items.map((entry) => {
                const expanded = expandedVersions === entry.id;
                const cachedVersions = versionsByTemplate[entry.id];
                const versions = Array.isArray(cachedVersions) ? cachedVersions : undefined;
                const hideVersions = expanded && !!versions;
                return (
                  <li
                    key={entry.id}
                    className="min-w-0 rounded border border-border bg-surface-muted p-3"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="min-w-0 break-words text-sm font-medium">{entry.name}</span>
                      <Badge tone="neutral">v{entry.version}</Badge>
                    </div>
                    <p className="mt-1 text-xs text-muted">
                      {entry.uses} use(s) · {entry.total_field_edits} field edit(s)
                    </p>
                    {entry.most_edited_fields.length > 0 && (
                      <p className="mt-1 break-words text-xs text-muted">
                        Top edited fields:{' '}
                        {entry.most_edited_fields
                          .map(({ field, count }) => `${field} (${count})`)
                          .join(', ')}
                      </p>
                    )}
                    {entry.last_used_at && (
                      <p className="mt-1 text-xs text-muted">
                        Last used: {formatDate(entry.last_used_at)}
                      </p>
                    )}
                    <Button
                      aria-label={`${hideVersions ? 'Hide' : 'View'} versions for ${entry.name}`}
                      aria-expanded={expanded}
                      variant="outline"
                      size="sm"
                      className="mt-2 min-h-11 w-full sm:w-auto"
                      onClick={() => void toggleTemplateVersions(entry.id)}
                      disabled={versionsLoading !== null}
                    >
                      {hideVersions ? 'Hide versions' : 'Versions'}
                    </Button>
                    {expanded && (
                      <>
                        {versionsLoading === entry.id && <p role="status">Loading versions…</p>}
                        {versionsError && <p role="alert">{versionsError}</p>}
                        {versions &&
                          (versions.length ? (
                            <ul className="mt-2 space-y-1">
                              {versions.map((version) => (
                                <li
                                  key={version.version_id}
                                  className="flex flex-wrap items-center gap-2 text-xs"
                                >
                                  <span className="min-w-0 break-words">{version.version_id}</span>
                                  {version.is_current && <Badge tone="neutral">Current</Badge>}
                                </li>
                              ))}
                            </ul>
                          ) : (
                            <EmptyNote>No versions available.</EmptyNote>
                          ))}
                      </>
                    )}
                  </li>
                );
              })}
            </ul>
          </>
        ) : (
          <EmptyNote>No template analytics yet.</EmptyNote>
        )}
      </Card>
    </div>
  );
}
