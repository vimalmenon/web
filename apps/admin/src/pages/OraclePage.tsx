import { useEffect, useState } from 'react';
import {
  Brain,
  Flag,
  Inbox,
  Lightbulb,
  ListChecks,
  RefreshCw,
  Scale,
  Sparkles,
  Target,
  Trash2,
} from 'lucide-react';
import {
  Avatar,
  Badge,
  Button,
  Card,
  ClearableInput,
  EmptyNote,
  ErrorNote,
  Input,
  PageHeader,
  Skeleton,
  Tabs,
  type Tone,
} from '../components/ui';
import FocusManagement from '../components/FocusManagement';
import OracleParametersSection from '../components/OracleParametersSection';
import OracleScopeEditor from '../components/OracleScopeEditor';
import ScopeProfileCloneDialog from '../components/ScopeProfileCloneDialog';
import ScopeActivationApproval from '../components/ScopeActivationApproval';
import ScopeProfileEditor from '../components/ScopeProfileEditor';
import ScopeSandbox from '../components/ScopeSandbox';
import ScopeChangeFeed from '../components/ScopeChangeFeed';
import ScopeChangeRequestsPanel from '../components/ScopeChangeRequestsPanel';
import ScopeAllocationEditor from '../components/ScopeAllocationEditor';
import ScopeAllocationProposals from '../components/ScopeAllocationProposals';
import ScopeProfileTimeline from '../components/ScopeProfileTimeline';
import ScopeQuotaSummary from '../components/ScopeQuotaSummary';
import { useActiveProfile } from '../lib/activeProfile';
import ProfileBadge from '../components/ProfileBadge';
import ProfileProgressPanel from '../components/ProfileProgressPanel';
import { profileLabel } from '../lib/profileLabels';
import { createStory } from '../lib/helios';
import { useAuth } from '../context/AuthContext';
import {
  activateProfile,
  answerQuestion,
  approveProposal,
  askQuestion,
  deleteGuideline,
  digestOracle,
  focusOracle,
  getGapReport,
  getKnowledge,
  getOracleFocus,
  getProfilesDrift,
  getProfilesHealth,
  getScopeQuota,
  listGuidelines,
  listProposals,
  listQuestions,
  proposeImprovements,
  previewProfileActivation,
  queryOracle,
  rejectProposal,
  upsertGuideline,
} from '../lib/oracle';
import { buildQuotaSummary, formatPct } from '../lib/scopeQuota';
import type {
  GapReportResponse,
  Guideline,
  OracleDecision,
  OracleDigest,
  OracleFocus,
  OracleFocusChat,
  OracleKnowledge,
  OracleQuestion,
  Proposal,
  ScopeProfile,
  ScopeProfileActivationPreview,
  ScopeProfileHealthWarning,
  ScopeQuotaResponse,
} from '../lib/oracle';

const inputClass =
  'w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-foreground placeholder:text-muted focus:border-primary focus:outline-none';

const STALE_DAYS = 30;

const severityTone: Record<string, Tone> = {
  high: 'danger',
  medium: 'warning',
  low: 'neutral',
};

export default function OraclePage() {
  const [question, setQuestion] = useState('');
  const [clarification, setClarification] = useState('');
  const [decision, setDecision] = useState<OracleDecision | null>(null);
  const [focus, setFocus] = useState<OracleFocus | null>(null);
  const [guidelines, setGuidelines] = useState<Guideline[]>([]);
  const [proposals, setProposals] = useState<Proposal[]>([]);
  const [gapReport, setGapReport] = useState<GapReportResponse | null>(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState('');
  const [priority, setPriority] = useState('0');
  const [loadingQuestion, setLoadingQuestion] = useState(false);
  const [savingGuideline, setSavingGuideline] = useState(false);
  const [proposingImprovements, setProposingImprovements] = useState(false);
  const [generatingGapReport, setGeneratingGapReport] = useState(false);
  const [processingProposal, setProcessingProposal] = useState<string | null>(null);
  const [sharingGap, setSharingGap] = useState<number | null>(null);
  const [sharedGap, setSharedGap] = useState<number | null>(null);
  const [suggestionNote, setSuggestionNote] = useState('');
  const [focusMessage, setFocusMessage] = useState('');
  const [focusClarification, setFocusClarification] = useState('');
  const [focusResult, setFocusResult] = useState<OracleFocusChat | null>(null);
  const [sendingFocus, setSendingFocus] = useState(false);
  const [error, setError] = useState('');
  const [questions, setQuestions] = useState<OracleQuestion[]>([]);
  const [newQuestion, setNewQuestion] = useState('');
  const [answerDrafts, setAnswerDrafts] = useState<Record<string, string>>({});
  const [digest, setDigest] = useState<OracleDigest | null>(null);
  const [knowledge, setKnowledge] = useState<OracleKnowledge | null>(null);
  const [askingQuestion, setAskingQuestion] = useState(false);
  const [answeringId, setAnsweringId] = useState<string | null>(null);
  const [digesting, setDigesting] = useState(false);
  const [activeTab, setActiveTab] = useState<
    'overview' | 'ask' | 'knowledge' | 'decisions' | 'scope'
  >('overview');

  const refresh = async () => {
    setGuidelines(await listGuidelines());
  };

  const {
    profiles,
    activeProfile,
    allocations,
    loading: profilesLoading,
    error: contextProfileError,
    reload: reloadProfiles,
    setActiveProfile,
  } = useActiveProfile();
  const [driftedProfiles, setDriftedProfiles] = useState<Set<string>>(new Set());
  const [healthWarnings, setHealthWarnings] = useState(
    () => new Map<string, ScopeProfileHealthWarning[]>()
  );
  const [profileActionError, setProfileActionError] = useState('');
  const profileError = profileActionError || contextProfileError || '';
  const [activatingProfile, setActivatingProfile] = useState<string | null>(null);
  const [activationPreview, setActivationPreview] = useState<ScopeProfileActivationPreview | null>(
    null
  );
  const [previewingProfile, setPreviewingProfile] = useState<string | null>(null);
  const [activationError, setActivationError] = useState('');
  const [cloningProfile, setCloningProfile] = useState<ScopeProfile | null>(null);
  const [editingProfile, setEditingProfile] = useState<ScopeProfile | null>(null);
  const [historyProfile, setHistoryProfile] = useState<ScopeProfile | null>(null);
  const [creatingProfile, setCreatingProfile] = useState(false);
  const { isAdmin } = useAuth();
  const [quota, setQuota] = useState<ScopeQuotaResponse | null>(null);
  const [quotaLoading, setQuotaLoading] = useState(true);

  const loadHealth = async () => {
    try {
      const { profiles } = await getProfilesHealth();
      setHealthWarnings(new Map(profiles.map(({ name, warnings }) => [name, warnings])));
    } catch {
      setHealthWarnings(new Map());
    }
  };

  const loadProfileDetails = () => {
    setQuotaLoading(true);
    void loadHealth();
    void getScopeQuota()
      .then((data) => setQuota(data))
      .catch(() => setQuota(null))
      .finally(() => setQuotaLoading(false));
  };

  const loadProfiles = async () => {
    setProfileActionError('');
    loadProfileDetails();
    await reloadProfiles();
  };

  const loadDrift = async () => {
    try {
      const result = await getProfilesDrift();
      setDriftedProfiles(
        new Set(result.profiles.filter((profile) => profile.drifted).map((profile) => profile.name))
      );
    } catch {
      setDriftedProfiles(new Set());
    }
  };

  const switchProfile = async (name: string) => {
    if (activatingProfile !== null || previewingProfile !== null) return;
    setProfileActionError('');
    if (name === 'admin') {
      setActivationPreview(null);
      setActivationError('');
      setActivatingProfile(name);
      try {
        await activateProfile(name);
        setActiveProfile(name);
        await loadProfiles();
      } catch {
        setProfileActionError('Could not activate the scope profile.');
      } finally {
        setActivatingProfile(null);
      }
      return;
    }

    setPreviewingProfile(name);
    setActivationError('');
    try {
      const preview = await previewProfileActivation(name);
      if (preview.requires_confirmation) {
        setActivationPreview(preview);
      } else {
        await activateProfile(name);
        setActiveProfile(name);
        await loadProfiles();
      }
    } catch {
      setProfileActionError('Could not load the scope change diff.');
    } finally {
      setPreviewingProfile(null);
    }
  };

  const confirmActivation = async () => {
    if (!activationPreview || activatingProfile !== null) return;
    const pending = activationPreview;
    setActivatingProfile(pending.profile);
    setActivationError('');
    try {
      await activateProfile(pending.profile, { confirm: true, diff_hash: pending.diff_hash });
      setActiveProfile(pending.profile);
      setActivationPreview(null);
      await loadProfiles();
    } catch (err) {
      const stalePreview =
        (err as { preview?: ScopeProfileActivationPreview | null } | null)?.preview ?? null;
      if (stalePreview) {
        setActivationPreview(stalePreview);
        setActivationError(
          err instanceof Error
            ? err.message
            : 'Scope or profile changed since preview; review the updated diff and confirm again.'
        );
      } else {
        setActivationError('Could not activate the scope profile.');
      }
    } finally {
      setActivatingProfile(null);
    }
  };

  const cancelActivation = () => {
    if (activatingProfile !== null) return;
    setActivationPreview(null);
    setActivationError('');
  };

  // Load data based on active tab (lazy loading)
  useEffect(() => {
    if (activeTab === 'overview') {
      // Only load essential data for overview tab
      void Promise.all([refresh(), getOracleFocus(), listProposals()])
        .then(([, nextFocus, nextProposals]) => {
          setFocus(nextFocus);
          setProposals(nextProposals);
        })
        .catch(() => setError('Could not load Oracle data.'));
    } else if (activeTab === 'ask') {
      // Load questions when user switches to ask tab
      void listQuestions()
        .then((nextQuestions) => setQuestions(nextQuestions))
        .catch(() => setError('Could not load questions.'));
    } else if (activeTab === 'knowledge') {
      // Load knowledge and questions when user switches to knowledge tab
      // (questions are needed for the Q&A section on this tab)
      void Promise.all([getKnowledge(), listQuestions()])
        .then(([nextKnowledge, nextQuestions]) => {
          setKnowledge(nextKnowledge);
          setQuestions(nextQuestions);
        })
        .catch(() => setError('Could not load knowledge data.'));
    } else if (activeTab === 'scope') {
      // Load profiles and drift when user switches to scope tab
      void loadProfileDetails();
      void loadDrift();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  const ask = async () => {
    const value = question.trim();
    if (!value || loadingQuestion) return;

    setLoadingQuestion(true);
    setError('');
    try {
      setDecision(await queryOracle(value));
    } catch {
      setError('Could not query the Oracle.');
    } finally {
      setLoadingQuestion(false);
    }
  };

  const submitClarification = async () => {
    const value = clarification.trim();
    if (!value || loadingQuestion) return;

    setLoadingQuestion(true);
    setError('');
    try {
      setDecision(await queryOracle(`${question.trim()}\n\nClarification: ${value}`));
      setClarification('');
    } catch {
      setError('Could not query the Oracle.');
    } finally {
      setLoadingQuestion(false);
    }
  };

  const submitFocus = async () => {
    const message = focusMessage.trim();
    if (!message || sendingFocus) return;

    setSendingFocus(true);
    setError('');
    setFocusResult(null);
    try {
      const result = await focusOracle(message);
      setFocusResult(result);
      if (result.action === 'focus' || result.action === 'defocus') {
        setFocusMessage('');
        setFocus(await getOracleFocus());
      }
    } catch {
      setError('Could not update the Oracle focus.');
    } finally {
      setSendingFocus(false);
    }
  };

  const submitFocusClarification = async () => {
    const value = focusClarification.trim();
    if (!value || sendingFocus) return;

    setSendingFocus(true);
    setError('');
    try {
      const result = await focusOracle(`${focusMessage.trim()}\n\nClarification: ${value}`);
      setFocusResult(result);
      if (result.action === 'focus' || result.action === 'defocus') {
        setFocusMessage('');
        setFocusClarification('');
        setFocus(await getOracleFocus());
      }
    } catch {
      setError('Could not update the Oracle focus.');
    } finally {
      setSendingFocus(false);
    }
  };

  const addGuideline = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!title.trim() || !content.trim() || savingGuideline) return;

    setSavingGuideline(true);
    setError('');
    try {
      await upsertGuideline({
        title: title.trim(),
        content: content.trim(),
        category: category.trim() || undefined,
        priority: Number(priority) || 0,
      });
      setTitle('');
      setContent('');
      setCategory('');
      setPriority('0');
      setGuidelines(await listGuidelines());
    } catch {
      setError('Could not save the guideline.');
    } finally {
      setSavingGuideline(false);
    }
  };

  const removeGuideline = async (id: string) => {
    setError('');
    try {
      await deleteGuideline(id);
      setGuidelines(await listGuidelines());
    } catch {
      setError('Could not delete the guideline.');
    }
  };

  const suggestImprovements = async () => {
    if (proposingImprovements) return;

    setProposingImprovements(true);
    setSuggestionNote('');
    setError('');
    try {
      const suggested = await proposeImprovements();
      setProposals(await listProposals());
      setSuggestionNote(`${suggested.length} proposals suggested`);
    } catch {
      setError('Could not propose improvements.');
    } finally {
      setProposingImprovements(false);
    }
  };

  const generateGapReport = async () => {
    if (generatingGapReport) return;

    setGeneratingGapReport(true);
    setError('');
    try {
      setGapReport(await getGapReport());
    } catch {
      setError('Could not generate the gap report.');
    } finally {
      setGeneratingGapReport(false);
    }
  };

  const shareGap = async (
    index: number,
    title: string,
    description: string,
    gapPriority: number
  ) => {
    if (sharingGap !== null) return;

    setSharingGap(index);
    setSharedGap(null);
    setError('');
    try {
      await createStory(title, description, Math.min(gapPriority, 4));
      setSharedGap(index);
    } catch {
      setError('Could not share the gap to PM.');
    } finally {
      setSharingGap(null);
    }
  };

  const reviewProposal = async (id: string, approve: boolean) => {
    if (processingProposal) return;

    setProcessingProposal(id);
    setError('');
    try {
      if (approve) {
        await approveProposal(id);
      } else {
        await rejectProposal(id);
      }
      setProposals(await listProposals());
    } catch {
      setError(`Could not ${approve ? 'approve' : 'reject'} the proposal.`);
    } finally {
      setProcessingProposal(null);
    }
  };

  const submitQuestion = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const value = newQuestion.trim();
    if (!value || askingQuestion) return;
    setAskingQuestion(true);
    setError('');
    try {
      await askQuestion(value);
      setNewQuestion('');
      setQuestions(await listQuestions());
    } catch {
      setError('Could not ask the product owner.');
    } finally {
      setAskingQuestion(false);
    }
  };

  const submitAnswer = async (id: string) => {
    const value = (answerDrafts[id] ?? '').trim();
    if (!value || answeringId !== null) return;
    setAnsweringId(id);
    setError('');
    try {
      await answerQuestion(id, value);
      setAnswerDrafts((drafts) => {
        const next = { ...drafts };
        delete next[id];
        return next;
      });
      setQuestions(await listQuestions());
    } catch {
      setError('Could not answer the question.');
    } finally {
      setAnsweringId(null);
    }
  };

  const runDigest = async () => {
    if (digesting) return;
    setDigesting(true);
    setError('');
    setDigest(null);
    try {
      setDigest(await digestOracle());
      setKnowledge(await getKnowledge());
    } catch {
      setError('Could not digest knowledge updates.');
    } finally {
      setDigesting(false);
    }
  };

  const pendingProposals = proposals.filter((proposal) => proposal.status === 'pending');
  const processedProposals = proposals.filter((proposal) => proposal.status !== 'pending');
  const pendingQuestions = questions.filter((question) => question.status === 'pending');
  const answeredQuestions = questions.filter((question) => question.status !== 'pending');
  const focusedTargets = focusResult?.focused ?? focus?.focused ?? [];
  const defocusedTargets = focusResult?.defocused ?? focus?.defocused ?? [];
  const quotaSummary =
    quota !== null && !quotaLoading ? buildQuotaSummary(allocations, quota) : null;

  return (
    <div className="mx-auto min-w-0 w-full max-w-full">
      <PageHeader
        title="Business Oracle"
        description="Ask business questions, manage operating guidelines, and review Oracle decisions."
        avatar={<Avatar src="/avatars/oracle.jpg" alt="Oracle portrait" initials="OR" size="lg" />}
      />

      {error && <ErrorNote>{error}</ErrorNote>}

      <Tabs
        aria-label="Business Oracle sections"
        options={[
          { value: 'overview', label: 'Overview' },
          { value: 'ask', label: 'Ask' },
          { value: 'knowledge', label: 'Knowledge' },
          { value: 'decisions', label: 'Decisions' },
          { value: 'scope', label: 'Scope' },
        ]}
        value={activeTab}
        onValueChange={setActiveTab}
        grow
        className="mt-6 w-full"
      />

      <div className="mt-4 space-y-4">
        {activeTab === 'overview' && (
          <>
            <Card as="section">
              <div className="flex items-center gap-2">
                <Brain aria-hidden className="h-5 w-5 shrink-0 text-primary" />
                <h3 className="min-w-0 break-words wrap-anywhere text-lg font-semibold">Focus</h3>
              </div>

              {focus && (
                <>
                  <p className="mt-4 whitespace-pre-wrap break-words font-semibold">
                    {focus.focus}
                  </p>

                  {focus.top_guidelines.length === 0 && focus.recent_decisions.length === 0 ? (
                    <div className="mt-4">
                      <EmptyNote>No focus details yet.</EmptyNote>
                    </div>
                  ) : (
                    <div className="mt-4 space-y-2 text-sm text-muted">
                      {focus.top_guidelines.map((guideline) => (
                        <p key={guideline.id} className="break-words">
                          [{guideline.category}] {guideline.title}
                        </p>
                      ))}
                      {focus.recent_decisions.map((item) => (
                        <p key={item.id} className="break-words">
                          Q: {item.question} — Decision: {item.decision}
                        </p>
                      ))}
                    </div>
                  )}
                </>
              )}
            </Card>

            <FocusManagement profiles={profiles} activeProfile={activeProfile} />

            <Card as="section">
              <div className="flex items-center gap-2">
                <Target aria-hidden className="h-5 w-5 shrink-0 text-primary" />
                <h3 className="min-w-0 break-words wrap-anywhere text-lg font-semibold">
                  Focus & Defocus
                </h3>
              </div>

              <p className="mt-2 break-words text-sm text-muted">
                Tell the Oracle which story or feature to focus on next, or which to deprioritize.
              </p>

              <form
                className="mt-4 flex flex-col gap-3 sm:flex-row"
                onSubmit={(event) => {
                  event.preventDefault();
                  void submitFocus();
                }}
              >
                <ClearableInput
                  value={focusMessage}
                  onChange={setFocusMessage}
                  placeholder='e.g. "focus on COM-608" or "defocus the PWA"'
                  aria-label="Focus instruction"
                  className="px-3 py-2"
                  disabled={sendingFocus}
                />
                <Button
                  type="submit"
                  variant="primary"
                  className="w-full shrink-0 sm:w-auto"
                  disabled={sendingFocus || !focusMessage.trim()}
                >
                  {sendingFocus ? 'Updating…' : 'Set focus'}
                </Button>
              </form>

              {focusResult && focusResult.action === 'clarify' && (
                <div className="mt-5 space-y-3">
                  <p className="break-words rounded-lg border border-accent bg-accent/5 px-3 py-2 text-sm text-accent">
                    <span className="font-semibold">The Oracle needs clarification:</span>{' '}
                    {focusResult.clarifying_question}
                  </p>
                  <form
                    className="space-y-3"
                    onSubmit={(event) => {
                      event.preventDefault();
                      void submitFocusClarification();
                    }}
                  >
                    <textarea
                      value={focusClarification}
                      onChange={(event) => setFocusClarification(event.target.value)}
                      placeholder="Explain in simple text…"
                      aria-label="Focus clarification"
                      rows={3}
                      className={inputClass}
                    />
                    <Button
                      type="submit"
                      variant="primary"
                      disabled={sendingFocus || !focusClarification.trim()}
                    >
                      {sendingFocus ? 'Updating…' : 'Answer'}
                    </Button>
                  </form>
                </div>
              )}

              {focusResult && focusResult.action !== 'clarify' && (
                <p className="mt-5 break-words rounded-lg border border-border bg-surface px-3 py-2 text-sm">
                  {focusResult.action === 'focus'
                    ? `Focused on ${focusResult.target}`
                    : `Defocused ${focusResult.target}`}
                </p>
              )}

              {focusedTargets.length === 0 && defocusedTargets.length === 0 && !focusResult ? (
                <div className="mt-5">
                  <EmptyNote>No focus targets yet.</EmptyNote>
                </div>
              ) : (
                <div className="mt-5 space-y-3 text-sm text-muted">
                  <div>
                    <p className="mb-2">Focused</p>
                    <div className="flex flex-wrap gap-2">
                      {focusedTargets.map((target) => (
                        <Badge key={target}>{target}</Badge>
                      ))}
                    </div>
                  </div>
                  <div>
                    <p className="mb-2">Defocused</p>
                    <div className="flex flex-wrap gap-2">
                      {defocusedTargets.map((target) => (
                        <Badge key={target}>{target}</Badge>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </Card>
          </>
        )}

        {activeTab === 'ask' && (
          <>
            <Card as="section">
              <div className="flex items-center gap-2">
                <Sparkles aria-hidden className="h-5 w-5 shrink-0 text-primary" />
                <h3 className="min-w-0 break-words wrap-anywhere text-lg font-semibold">
                  Ask the Oracle
                </h3>
              </div>

              <form
                className="mt-4 space-y-3"
                onSubmit={(event) => {
                  event.preventDefault();
                  void ask();
                }}
              >
                <textarea
                  value={question}
                  onChange={(event) => setQuestion(event.target.value)}
                  placeholder="What business decision should the Oracle help with?"
                  aria-label="Oracle question"
                  rows={4}
                  className={inputClass}
                />
                <Button
                  type="submit"
                  variant="primary"
                  disabled={loadingQuestion || !question.trim()}
                >
                  <Sparkles aria-hidden className="h-4 w-4" />
                  {loadingQuestion ? 'Thinking…' : 'Ask Oracle'}
                </Button>
              </form>

              {decision && (
                <div className="mt-5 border-t border-border pt-5">
                  {decision.clarifying_question ? (
                    <div className="space-y-3">
                      <p className="break-words rounded-lg border border-accent bg-accent/5 px-3 py-2 text-sm text-accent">
                        <span className="font-semibold">The Oracle needs clarification:</span>{' '}
                        {decision.clarifying_question}
                      </p>
                      <form
                        className="space-y-3"
                        onSubmit={(event) => {
                          event.preventDefault();
                          void submitClarification();
                        }}
                      >
                        <textarea
                          value={clarification}
                          onChange={(event) => setClarification(event.target.value)}
                          placeholder="Explain in simple text…"
                          aria-label="Clarification"
                          rows={3}
                          className={inputClass}
                        />
                        <Button
                          type="submit"
                          variant="primary"
                          disabled={loadingQuestion || !clarification.trim()}
                        >
                          <Sparkles aria-hidden className="h-4 w-4" />
                          {loadingQuestion ? 'Thinking…' : 'Answer'}
                        </Button>
                      </form>
                    </div>
                  ) : (
                    <>
                      <p className="break-words text-sm font-semibold">{decision.decision}</p>
                      <p className="mt-2 whitespace-pre-wrap break-words text-sm text-muted">
                        {decision.rationale}
                      </p>
                    </>
                  )}
                  {decision.guidelines_used.length > 0 && (
                    <div className="mt-4 flex flex-wrap gap-2">
                      {decision.guidelines_used.map((id) => (
                        <Badge key={id}>{id}</Badge>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </Card>
          </>
        )}

        {activeTab === 'knowledge' && (
          <>
            <Card as="section">
              <div className="flex items-center gap-2">
                <Inbox aria-hidden className="h-5 w-5 shrink-0 text-primary" />
                <h3 className="min-w-0 break-words wrap-anywhere text-lg font-semibold">
                  Product Owner Q&A
                </h3>
              </div>

              <div className="mt-4">
                <Button variant="primary" onClick={() => void runDigest()} disabled={digesting}>
                  <RefreshCw aria-hidden className="h-4 w-4" />
                  {digesting ? 'Digesting…' : 'Digest knowledge'}
                </Button>
                {digest &&
                  (digest.updated ? (
                    <p className="mt-3 whitespace-pre-wrap break-words text-sm">{digest.summary}</p>
                  ) : (
                    <div className="mt-3">
                      <EmptyNote>{digest.summary}</EmptyNote>
                    </div>
                  ))}
              </div>

              <form className="mt-4 flex flex-col gap-3 sm:flex-row" onSubmit={submitQuestion}>
                <ClearableInput
                  value={newQuestion}
                  onChange={setNewQuestion}
                  placeholder="Ask the product owner a question…"
                  aria-label="Ask the product owner"
                  className="px-3 py-2"
                  disabled={askingQuestion}
                />
                <Button
                  type="submit"
                  variant="primary"
                  className="shrink-0"
                  disabled={askingQuestion || !newQuestion.trim()}
                >
                  {askingQuestion ? 'Asking…' : 'Ask'}
                </Button>
              </form>

              {pendingQuestions.length > 0 && (
                <div className="mt-5 space-y-3">
                  <p className="text-sm font-semibold">Pending questions</p>
                  {pendingQuestions.map((question) => (
                    <div key={question.id} className="rounded-lg border border-border p-3">
                      <p className="break-words text-sm">{question.question}</p>
                      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                        <textarea
                          value={answerDrafts[question.id] ?? ''}
                          onChange={(event) =>
                            setAnswerDrafts((drafts) => ({
                              ...drafts,
                              [question.id]: event.target.value,
                            }))
                          }
                          placeholder="Answer the question…"
                          aria-label={`Answer: ${question.question}`}
                          rows={2}
                          className={inputClass}
                        />
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={
                            answeringId === question.id || !(answerDrafts[question.id] ?? '').trim()
                          }
                          onClick={() => void submitAnswer(question.id)}
                        >
                          {answeringId === question.id ? 'Answering…' : 'Answer'}
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {answeredQuestions.length > 0 && (
                <div className="mt-5 space-y-2 text-sm text-muted">
                  <p className="font-semibold text-foreground">Answered</p>
                  {answeredQuestions.map((question) => (
                    <p key={question.id} className="break-words">
                      Q: {question.question} — A: {question.answer}
                    </p>
                  ))}
                </div>
              )}

              {knowledge && knowledge.content && (
                <div className="mt-5 border-t border-border pt-4">
                  <p className="text-sm font-semibold">Knowledge</p>
                  <p className="mt-1 whitespace-pre-wrap break-words text-sm text-muted">
                    {knowledge.content}
                  </p>
                </div>
              )}
            </Card>

            <Card as="section">
              <div className="flex items-center gap-2">
                <Scale aria-hidden className="h-5 w-5 shrink-0 text-primary" />
                <h3 className="min-w-0 break-words wrap-anywhere text-lg font-semibold">
                  Guidelines
                </h3>
              </div>

              <form className="mt-4 space-y-3" onSubmit={(event) => void addGuideline(event)}>
                <ClearableInput
                  value={title}
                  onChange={setTitle}
                  placeholder="Title"
                  aria-label="Guideline title"
                  className="px-3 py-2"
                  disabled={savingGuideline}
                />
                <textarea
                  value={content}
                  onChange={(event) => setContent(event.target.value)}
                  placeholder="Guideline content"
                  aria-label="Guideline content"
                  rows={3}
                  className={inputClass}
                />
                <div className="grid gap-3 sm:grid-cols-2">
                  <ClearableInput
                    value={category}
                    onChange={setCategory}
                    placeholder="Category"
                    aria-label="Guideline category"
                    className="px-3 py-2"
                    disabled={savingGuideline}
                  />
                  <Input
                    type="number"
                    value={priority}
                    onChange={(event) => setPriority(event.target.value)}
                    placeholder="Priority"
                    aria-label="Guideline priority"
                    className="w-full"
                  />
                </div>
                <Button
                  type="submit"
                  variant="primary"
                  disabled={savingGuideline || !title.trim() || !content.trim()}
                >
                  {savingGuideline ? 'Saving…' : 'Add guideline'}
                </Button>
              </form>

              <div className="mt-5 space-y-3">
                {guidelines.length === 0 ? (
                  <EmptyNote>No guidelines yet.</EmptyNote>
                ) : (
                  guidelines.map((guideline) => (
                    <div
                      key={guideline.id}
                      className="flex items-start justify-between gap-3 rounded-lg border border-border p-3"
                    >
                      <div className="min-w-0">
                        <p className="break-words font-medium">{guideline.title}</p>
                        <p className="mt-1 break-words text-sm text-muted">
                          {guideline.category || 'Uncategorized'} · Priority {guideline.priority}
                        </p>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => void removeGuideline(guideline.id)}
                        aria-label={`Delete ${guideline.title}`}
                        className="shrink-0 text-danger"
                      >
                        <Trash2 aria-hidden className="h-4 w-4" />
                      </Button>
                    </div>
                  ))
                )}
              </div>
            </Card>
          </>
        )}

        {activeTab === 'decisions' && (
          <>
            <Card as="section">
              <div className="flex items-center gap-2">
                <Lightbulb aria-hidden className="h-5 w-5 shrink-0 text-primary" />
                <h3 className="min-w-0 break-words wrap-anywhere text-lg font-semibold">
                  Self-improvement
                </h3>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-3">
                <Button
                  variant="primary"
                  onClick={() => void suggestImprovements()}
                  disabled={proposingImprovements}
                >
                  <Lightbulb aria-hidden className="h-4 w-4" />
                  {proposingImprovements ? 'Proposing…' : 'Propose improvements'}
                </Button>
                {suggestionNote && <span className="text-sm text-muted">{suggestionNote}</span>}
              </div>

              <div className="mt-5 space-y-3">
                {proposals.length === 0 ? (
                  <EmptyNote>No proposals yet.</EmptyNote>
                ) : (
                  <>
                    {pendingProposals.map((proposal) => (
                      <div key={proposal.id} className="rounded-lg border border-border p-3">
                        <p className="break-words font-semibold">{proposal.title}</p>
                        <p className="mt-1 break-words text-sm text-muted">{proposal.content}</p>
                        <p className="mt-2 break-words text-xs text-muted">
                          {proposal.category || 'Uncategorized'} · Priority {proposal.priority}
                        </p>
                        <div className="mt-3 flex flex-wrap gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            className="min-h-11"
                            disabled={processingProposal !== null}
                            onClick={() => void reviewProposal(proposal.id, true)}
                          >
                            Approve
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            className="min-h-11"
                            disabled={processingProposal !== null}
                            onClick={() => void reviewProposal(proposal.id, false)}
                          >
                            Reject
                          </Button>
                        </div>
                      </div>
                    ))}

                    {processedProposals.length > 0 && (
                      <div className="space-y-1 text-sm text-muted">
                        {processedProposals.map((proposal) => (
                          <p key={proposal.id} className="break-words">
                            {proposal.title} · {proposal.status}
                          </p>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </div>
            </Card>

            <Card as="section">
              <div className="flex items-center gap-2">
                <ListChecks aria-hidden className="h-5 w-5 shrink-0 text-primary" />
                <h3 className="min-w-0 break-words wrap-anywhere text-lg font-semibold">
                  Gap report
                </h3>
              </div>

              <div className="mt-4">
                <Button
                  variant="primary"
                  onClick={() => void generateGapReport()}
                  disabled={generatingGapReport}
                >
                  <ListChecks aria-hidden className="h-4 w-4" />
                  {generatingGapReport ? 'Generating…' : 'Generate report'}
                </Button>
              </div>

              {gapReport && (
                <div className="mt-5 space-y-3">
                  {gapReport.gaps.length === 0 ? (
                    <EmptyNote>No gaps identified</EmptyNote>
                  ) : (
                    gapReport.gaps.map((gap, index) => (
                      <div
                        key={`${gap.title}-${index}`}
                        className="rounded-lg border border-border p-3"
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="min-w-0 break-words font-semibold">{gap.title}</p>
                          <Badge tone={severityTone[gap.severity.toLowerCase()] ?? 'neutral'}>
                            {gap.severity}
                          </Badge>
                          <span className="text-xs text-muted">Priority {gap.priority}</span>
                        </div>
                        <p className="mt-1 break-words text-sm text-muted">{gap.description}</p>
                        <div className="mt-3">
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={sharingGap !== null}
                            onClick={() =>
                              void shareGap(index, gap.title, gap.description, gap.priority)
                            }
                          >
                            {sharingGap === index
                              ? 'Sharing…'
                              : sharedGap === index
                                ? 'Shared ✓'
                                : 'Share to PM'}
                          </Button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </Card>
          </>
        )}
        {activeTab === 'scope' && (
          <>
            <Card as="section">
              <div className="flex flex-wrap items-center gap-2">
                <Scale aria-hidden className="h-5 w-5 shrink-0 text-primary" />
                <h3 className="min-w-0 break-words wrap-anywhere text-lg font-semibold">
                  Scope profiles
                </h3>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCreatingProfile(true)}
                  disabled={activatingProfile !== null || previewingProfile !== null}
                  className="ml-auto w-full sm:w-auto"
                >
                  New profile
                </Button>
              </div>
              <p className="mt-2 break-words text-sm text-muted">
                Choose which scope profile is active for Oracle answers.
              </p>
              {profilesLoading ? (
                <div className="mt-4">
                  <Skeleton rows={3} />
                </div>
              ) : profileError && profiles.length === 0 ? (
                <div className="mt-4">
                  <ErrorNote>{profileError}</ErrorNote>
                </div>
              ) : profiles.length === 0 ? (
                <div className="mt-4">
                  <EmptyNote>No scope profiles yet.</EmptyNote>
                </div>
              ) : (
                <>
                  <div
                    className="mt-4 flex flex-col gap-2"
                    role="group"
                    aria-label="Scope profiles"
                  >
                    {profiles.map((profile) => {
                      const label = profileLabel(profile.name, profiles);
                      const quotaLine = quotaSummary?.lines.find(
                        (line) => line.name === profile.name
                      );
                      const active = profile.name === activeProfile;
                      const switching = activatingProfile === profile.name;
                      const drifted = driftedProfiles.has(profile.name);
                      const warnings = healthWarnings.get(profile.name) ?? [];
                      const qCount = profile.oracle_query_count ?? 0;
                      const pCount = profile.po_pick_count ?? 0;
                      const neverUsed = !profile.last_applied_at && qCount === 0 && pCount === 0;
                      const stale =
                        !!profile.last_applied_at &&
                        Date.now() - new Date(profile.last_applied_at).getTime() >
                          STALE_DAYS * 24 * 60 * 60 * 1000;
                      return (
                        <div
                          key={profile.name}
                          className={`flex min-w-0 flex-wrap items-center rounded-lg border bg-surface ${
                            active ? 'border-primary' : 'border-border'
                          }`}
                        >
                          <button
                            type="button"
                            aria-current={active ? 'true' : undefined}
                            disabled={activatingProfile !== null}
                            onClick={() => void switchProfile(profile.name)}
                            className="min-h-11 min-w-0 basis-full whitespace-normal break-words rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {label}
                          </button>
                          <div className="ml-auto mr-2 flex shrink-0 items-center gap-1">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() =>
                                setHistoryProfile(
                                  historyProfile?.name === profile.name ? null : profile
                                )
                              }
                              aria-label={`History ${label}`}
                              disabled={activatingProfile !== null || previewingProfile !== null}
                            >
                              History
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setEditingProfile(profile)}
                              aria-label={`Edit ${label}`}
                              disabled={activatingProfile !== null}
                            >
                              Edit
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setCloningProfile(profile)}
                              aria-label={`Clone ${label}`}
                              disabled={activatingProfile !== null}
                            >
                              Clone
                            </Button>
                          </div>
                          {switching ? (
                            <Badge className="ml-3 mr-2 shrink-0">Switching…</Badge>
                          ) : active ? (
                            <ProfileBadge
                              profile={profile.name}
                              profiles={profiles}
                              prefix="Active: "
                              tone="success"
                              size="sm"
                              className="ml-3 mr-2 min-w-0"
                            />
                          ) : null}
                          {stale ? (
                            <Badge tone="warning" className="ml-3 mr-2 shrink-0">
                              Stale
                            </Badge>
                          ) : null}
                          {drifted ? (
                            <Badge tone="warning" className="ml-3 mr-2 shrink-0">
                              Scope drift
                            </Badge>
                          ) : null}
                          {warnings.length > 0 && (
                            <Badge tone="warning" wrap className="ml-3 mr-2 min-w-0">
                              {warnings.length} health{' '}
                              {warnings.length === 1 ? 'warning' : 'warnings'}
                            </Badge>
                          )}
                          <div className="basis-full px-3 pb-2 text-xs text-muted">
                            {neverUsed ? (
                              <span>Never used</span>
                            ) : (
                              <>
                                <span>
                                  {qCount} Oracle queries · {pCount} PO picks
                                </span>
                                {profile.last_applied_at ? (
                                  <span>
                                    {' '}
                                    · Applied{' '}
                                    {new Date(profile.last_applied_at).toLocaleDateString()}
                                    {profile.last_applied_by
                                      ? ` by ${profile.last_applied_by}`
                                      : ''}
                                  </span>
                                ) : null}
                              </>
                            )}
                          </div>
                          {quotaSummary && quotaLine && (
                            <dl className="min-w-0 basis-full px-3 pb-2 text-xs text-muted">
                              <dt className="sr-only">Allocation quota</dt>
                              <dd className="flex flex-wrap items-center gap-2 break-words">
                                <span className="min-w-0">
                                  Target {formatPct(quotaLine.targetPct)} · Actual{' '}
                                  {formatPct(quotaLine.actualPct)}
                                </span>
                                {quotaSummary.hasData && quotaLine.status === 'off-target' && (
                                  <Badge tone="warning" className="max-w-full gap-1">
                                    <Flag aria-hidden className="h-3 w-3 shrink-0" />
                                    <span className="min-w-0">
                                      Off target ±{quotaSummary.tolerancePct}pt
                                    </span>
                                  </Badge>
                                )}
                              </dd>
                            </dl>
                          )}
                          {warnings.length > 0 && (
                            <ul
                              aria-label={`Health warnings for ${label}`}
                              className="min-w-0 basis-full list-disc py-2 pl-7 pr-3 text-sm"
                            >
                              {warnings.map(({ kind, reference, field, message }, index) => (
                                <li
                                  key={`${kind}:${reference}:${field}:${index}`}
                                  className="break-words wrap-anywhere"
                                >
                                  {message}
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      );
                    })}
                  </div>
                  {activationPreview && (
                    <ScopeActivationApproval
                      preview={activationPreview}
                      confirming={activatingProfile === activationPreview.profile}
                      error={activationError}
                      onConfirm={() => void confirmActivation()}
                      onCancel={cancelActivation}
                    />
                  )}
                  {historyProfile && (
                    <ScopeProfileTimeline
                      profile={historyProfile}
                      onClose={() => setHistoryProfile(null)}
                    />
                  )}
                  <ScopeQuotaSummary
                    allocations={allocations}
                    quota={quota}
                    loading={quotaLoading}
                    labels={Object.fromEntries(
                      profiles.map(({ name }) => [name, profileLabel(name, profiles)])
                    )}
                  />
                  <ScopeAllocationEditor
                    allocations={allocations}
                    isAdmin={isAdmin}
                    onSaved={loadProfiles}
                  />
                  <ScopeAllocationProposals isAdmin={isAdmin} onApplied={loadProfiles} />
                  {profileError && (
                    <div className="mt-3">
                      <ErrorNote>{profileError}</ErrorNote>
                    </div>
                  )}
                </>
              )}
            </Card>
            {cloningProfile && (
              <ScopeProfileCloneDialog
                source={cloningProfile}
                onClose={() => setCloningProfile(null)}
                onCloned={async () => {
                  setCloningProfile(null);
                  await loadProfiles();
                }}
              />
            )}
            {creatingProfile && (
              <ScopeProfileEditor
                profile={null}
                onClose={() => setCreatingProfile(false)}
                onSaved={async () => {
                  setCreatingProfile(false);
                  await loadProfiles();
                }}
              />
            )}
            {editingProfile && (
              <ScopeProfileEditor
                profile={editingProfile}
                onClose={() => setEditingProfile(null)}
                onSaved={async () => {
                  setEditingProfile(null);
                  await loadProfiles();
                }}
              />
            )}
            {activeProfile && <ProfileProgressPanel profile={activeProfile} />}
            <OracleScopeEditor />
            <OracleParametersSection />
            <ScopeSandbox />
            <ScopeChangeRequestsPanel />
            <div id="scope-audit-log" className="scroll-mt-4">
              <ScopeChangeFeed />
            </div>
          </>
        )}
      </div>
    </div>
  );
}

// WCAG AA contrast verified (COM-4035): palette tokens and solid tone borders meet AA (normal text >= 4.5:1; UI boundaries >= 3:1).
