import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import LifecycleChecklist from '../components/LifecycleChecklist';
import ProfileBadge from '../components/ProfileBadge';
import { useBreadcrumbTrail } from '../context/BreadcrumbContext';
import {
  AdminPageShell,
  Badge,
  Button,
  Card,
  EmptyNote,
  ErrorNote,
  Skeleton,
  StoriesNav,
  StorySpecs,
  Textarea,
} from '../components/ui';
import { toSpecDraft } from '../components/ui/StorySpecs';
import type { StorySpecValues } from '../components/ui';
import { useProductOwnerData } from '../context/ProductOwnerDataContext';
import { submitAnswer, type SubmitAnswerResult } from '../lib/api';
import { getStorySpecs, setStorySpecs, type BlockedQuestion } from '../lib/helios';
import { listFocusAreas } from '../lib/oracle';
import {
  DONE_STATES,
  PROFILE_LABEL_PREFIX,
  PRIORITY_TONE,
  STORY_STATE,
  getStoryStateTone,
  priorityLabel,
  storyProfile,
} from '../lib/po';

export default function StoryDetailPage() {
  const { identifier } = useParams();
  const { backlog, loadingBacklog, backlogLoadError, refreshBacklog, loadDependencies } =
    useProductOwnerData();
  const [checkedIdentifier, setCheckedIdentifier] = useState<string>();
  const [refreshedStory, setRefreshedStory] = useState<{
    identifier: string;
    state: string;
  } | null>(null);
  const matched = backlog.find((item) => item.identifier === identifier);
  const story =
    matched && refreshedStory?.identifier === matched.identifier
      ? { ...matched, state: refreshedStory.state }
      : matched;
  const checking = checkedIdentifier !== identifier || loadingBacklog;
  const profileName = storyProfile(story?.labels);
  const otherLabels =
    story?.labels.filter((label) => !label.startsWith(PROFILE_LABEL_PREFIX)) ?? [];
  const [storyFocus, setStoryFocus] = useState<{
    active: string | null;
    inherited: boolean;
    loading: boolean;
    error: boolean;
  } | null>(null);

  useEffect(() => {
    if (!profileName) {
      setStoryFocus(null);
      return;
    }
    let cancelled = false;
    setStoryFocus({ active: null, inherited: false, loading: true, error: false });
    void listFocusAreas(profileName)
      .then((result) => {
        if (!cancelled) {
          setStoryFocus({
            active: result.active ?? result.fallback?.active ?? null,
            inherited: result.inherited === true,
            loading: false,
            error: false,
          });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setStoryFocus({ active: null, inherited: false, loading: false, error: true });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [profileName]);

  useEffect(() => {
    let active = true;
    setCheckedIdentifier(undefined);
    setRefreshedStory(null);
    void refreshBacklog().then(() => {
      if (active) setCheckedIdentifier(identifier);
    });
    return () => {
      active = false;
    };
  }, [identifier, refreshBacklog]);

  const breadcrumbItems = [
    { label: 'Epics', to: '/work/epics' },
    { label: 'Stories', to: '/stories/backlog' },
    { label: story ? `${story.identifier} — ${story.title}` : (identifier ?? 'Story') },
  ];
  useBreadcrumbTrail(breadcrumbItems);

  return (
    <AdminPageShell
      title={story ? `${story.identifier} — ${story.title}` : (identifier ?? 'Story')}
      description="Story details, acceptance criteria, dependencies and specs."
      actions={
        <Link
          to="/stories/backlog"
          className="inline-flex min-h-11 items-center text-primary underline"
        >
          Back to backlog
        </Link>
      }
      relatedLinks={[
        { to: '/stories/backlog', label: 'Story backlog' },
        { to: '/work/epics', label: 'Epics' },
      ]}
    >
      <StoriesNav />
      {backlogLoadError && (
        <ErrorNote onRetry={refreshBacklog}>Could not load the backlog.</ErrorNote>
      )}
      {story ? (
        <div className="space-y-4" data-lifecycle-target="story-details" tabIndex={-1}>
          <Card className="space-y-3 break-words">
            <div className="flex flex-wrap gap-2" data-lifecycle-target="state" tabIndex={-1}>
              <Badge tone={getStoryStateTone(story.state)} size="md">
                {story.state ?? 'No state'}
              </Badge>
              <Badge tone={PRIORITY_TONE[story.priority ?? 0]} size="md">
                {priorityLabel(story.priority)}
              </Badge>
            </div>
            <dl className="flex flex-wrap gap-x-4 gap-y-2 text-sm">
              <div data-lifecycle-target="profile" tabIndex={-1} className="min-w-0">
                <dt className="text-muted">Product profile</dt>
                <dd className="mt-1">
                  <ProfileBadge profile={profileName} />
                </dd>
              </div>
              <div className="min-w-0">
                <dt className="text-muted">Inherited focus</dt>
                <dd className="mt-1 flex min-w-0 flex-wrap items-center gap-2 break-words">
                  {!profileName ? (
                    <span className="text-sm text-muted">
                      Unassigned profile — no focus is inherited.
                    </span>
                  ) : !storyFocus || storyFocus.loading ? (
                    <span className="text-sm text-muted">Loading focus…</span>
                  ) : storyFocus.error ? (
                    <span className="text-sm text-muted">Could not load focus.</span>
                  ) : (
                    <>
                      {storyFocus.active ? (
                        <Badge tone="info" size="md" wrap>
                          {storyFocus.active}
                        </Badge>
                      ) : (
                        <span className="text-sm text-muted">
                          {storyFocus.inherited
                            ? 'No active focus in global fallback'
                            : 'No active focus'}
                        </span>
                      )}
                      {storyFocus.inherited && (
                        <Badge tone="neutral" size="md" wrap>
                          global fallback
                        </Badge>
                      )}
                    </>
                  )}
                </dd>
              </div>
              {story.parent && (
                <div data-lifecycle-target="parent" tabIndex={-1}>
                  <dt className="text-muted">Main story</dt>
                  <dd>{story.parent}</dd>
                </div>
              )}
              {story.assignee && (
                <div>
                  <dt className="text-muted">Assignee</dt>
                  <dd>{story.assignee}</dd>
                </div>
              )}
              {story.created_by && (
                <div data-lifecycle-target="created_by" tabIndex={-1}>
                  <dt className="text-muted">Created by</dt>
                  <dd>{story.created_by}</dd>
                </div>
              )}
            </dl>
            {otherLabels.length > 0 && (
              <ul aria-label="Story labels" className="flex flex-wrap gap-2">
                {otherLabels.map((label) => (
                  <li
                    key={label}
                    className="min-w-0 rounded border border-border px-2 py-1 text-sm"
                  >
                    {label}
                  </li>
                ))}
              </ul>
            )}
            {story.description && (
              <p className="whitespace-pre-wrap break-words">{story.description}</p>
            )}
          </Card>
          <StorySpecsEditor
            key={story.identifier}
            identifier={story.identifier}
            readOnly={
              checking ||
              backlogLoadError ||
              story.state === STORY_STATE.IN_REVIEW ||
              DONE_STATES.has(story.state ?? '')
            }
            loadDependencies={loadDependencies}
            refreshBacklog={refreshBacklog}
            onStoryStateRefreshed={(state) =>
              setRefreshedStory({ identifier: story.identifier, state })
            }
          />
          <div
            data-testid="lifecycle-checklist-panel"
            className="w-full min-w-0 max-w-full text-sm leading-relaxed text-muted"
          >
            <LifecycleChecklist story={{ ...story }} />
          </div>
        </div>
      ) : checking ? (
        <Card>
          <Skeleton />
        </Card>
      ) : !backlogLoadError ? (
        <EmptyNote>Story {identifier} was not found in the backlog.</EmptyNote>
      ) : null}
    </AdminPageShell>
  );
}

function StorySpecsEditor({
  identifier,
  readOnly,
  loadDependencies,
  refreshBacklog,
  onStoryStateRefreshed,
}: {
  identifier: string;
  readOnly: boolean;
  loadDependencies: () => Promise<void>;
  refreshBacklog: () => Promise<void>;
  onStoryStateRefreshed: (state: string) => void;
}) {
  const [draft, setDraft] = useState<StorySpecValues | null>(null);
  const [blockedQuestions, setBlockedQuestions] = useState<BlockedQuestion[]>([]);
  const [loadError, setLoadError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(false);

  useEffect(() => {
    let active = true;
    setLoadError(false);
    void getStorySpecs(identifier)
      .then((specs) => {
        if (!active) return;
        setDraft(toSpecDraft(specs));
        setBlockedQuestions(specs.blocked_questions ?? []);
      })
      .catch(() => {
        if (active) setLoadError(true);
      });
    return () => {
      active = false;
    };
  }, [identifier, attempt]);

  if (loadError)
    return (
      <ErrorNote onRetry={() => setAttempt((previous) => previous + 1)}>
        Could not load story specs.
      </ErrorNote>
    );
  if (!draft)
    return (
      <Card>
        <Skeleton />
      </Card>
    );

  const save = async () => {
    if (readOnly || saving) return;
    setSaving(true);
    setSaveError(false);
    try {
      setDraft(toSpecDraft(await setStorySpecs(identifier, draft)));
    } catch {
      setSaveError(true);
      return;
    } finally {
      setSaving(false);
    }
    await loadDependencies();
  };

  return (
    <>
      {saveError && <ErrorNote>Could not save story specs.</ErrorNote>}
      <fieldset disabled={saving}>
        <StorySpecs
          identifier={identifier}
          values={draft}
          readOnly={readOnly}
          saving={saving}
          onChange={setDraft}
          onSave={save}
        />
      </fieldset>
      <BlockedQuestionsPanel
        identifier={identifier}
        questions={blockedQuestions}
        onSubmitted={async (result) => {
          onStoryStateRefreshed(result.state);
          await refreshBacklog();
          await loadDependencies();
        }}
      />
    </>
  );
}

function BlockedQuestionsPanel({
  identifier,
  questions,
  onSubmitted,
}: {
  identifier: string;
  questions?: BlockedQuestion[] | null;
  onSubmitted: (result: SubmitAnswerResult) => Promise<void>;
}) {
  if (!questions || questions.length === 0) return null;

  return (
    <Card
      as="section"
      aria-labelledby="blocked-questions-heading"
      className="space-y-4 break-words"
    >
      <h2 id="blocked-questions-heading" className="text-base font-semibold">
        Blocked questions
      </h2>
      <ul className="space-y-4">
        {questions.map((question) => (
          <li key={question.id} className="min-w-0 space-y-3 break-words">
            <QuestionForm identifier={identifier} question={question} onSubmitted={onSubmitted} />
          </li>
        ))}
      </ul>
    </Card>
  );
}

function QuestionForm({
  identifier,
  question,
  onSubmitted,
}: {
  identifier: string;
  question: BlockedQuestion;
  onSubmitted: (result: SubmitAnswerResult) => Promise<void>;
}) {
  const [selected, setSelected] = useState<string | null>(null);
  const [otherMode, setOtherMode] = useState(false);
  const [otherText, setOtherText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(false);
  const otherInputId = `other-answer-${question.id}`;
  const canSubmit = selected !== null || (otherMode && otherText.trim() !== '');

  const submit = async () => {
    if (!canSubmit || submitting) return;
    setSubmitting(true);
    setError(false);
    try {
      const result = otherMode
        ? await submitAnswer(identifier, question.id, { free_text: otherText.trim() })
        : selected !== null
          ? await submitAnswer(identifier, question.id, { option_id: selected })
          : null;
      setSelected(null);
      setOtherMode(false);
      setOtherText('');
      if (result) await onSubmitted(result);
    } catch {
      setError(true);
      return;
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-3 break-words">
      <p className="break-words text-sm font-medium">{question.text}</p>
      <ol className="list-decimal space-y-2 pl-5">
        {question.options.map((option, index) => {
          const value = option.id ?? String(index);
          const active = !otherMode && selected === value;
          return (
            <li key={value} className="min-w-0 break-words">
              <Button
                variant={active ? 'primary' : 'outline'}
                aria-pressed={active}
                className="w-full! break-words whitespace-normal text-left sm:w-auto!"
                onClick={() => {
                  setSelected(value);
                  setOtherMode(false);
                }}
              >
                <span className="min-w-0 break-words">{option.label}</span>
                {option.recommended && (
                  <Badge tone="success" size="sm" wrap>
                    Recommended
                  </Badge>
                )}
              </Button>
            </li>
          );
        })}
      </ol>
      {question.allow_other && (
        <div className="space-y-2">
          <Button
            variant={otherMode ? 'primary' : 'outline'}
            aria-pressed={otherMode}
            onClick={() => {
              setOtherMode((previous) => !previous);
              setSelected(null);
            }}
          >
            Other
          </Button>
          {otherMode && (
            <div className="space-y-1">
              <label htmlFor={otherInputId} className="block text-sm font-medium">
                Other answer for {question.text}
              </label>
              <Textarea
                id={otherInputId}
                value={otherText}
                onChange={setOtherText}
                placeholder="Type your answer"
              />
            </div>
          )}
        </div>
      )}
      {error && <ErrorNote>Could not submit answer.</ErrorNote>}
      <Button
        variant="primary"
        disabled={!canSubmit || submitting}
        aria-busy={submitting}
        onClick={() => void submit()}
      >
        {submitting ? 'Submitting…' : 'Submit'}
      </Button>
    </div>
  );
}
