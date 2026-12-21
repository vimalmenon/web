import { useEffect, useMemo, useState, type FormEvent } from 'react';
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
  Textarea,
} from '../components/ui';
import { useProductOwnerData } from '../context/ProductOwnerDataContext';
import {
  getAllStorySpecs,
  getStorySpecs,
  qaReview,
  type QAReviewInput,
  type StorySpecs,
} from '../lib/helios';
import { PRIORITY_TONE, STATE_TONE, STORY_STATE, priorityLabel } from '../lib/po';
import { deriveQa, resolveAcceptanceCriteria, validateVerdict } from '../lib/qa';

const linkClass = 'inline-flex min-h-11 items-center text-sm text-primary underline';
const evidenceLabel = 'QA evidence links (required to sign off)';
const findingsLabel = 'Findings (required when sending back)';

function parseEvidence(value: string) {
  return value
    .split(/[,\n]/)
    .map((link) => link.trim())
    .filter(Boolean);
}

export default function StoryQaReviewQueuePage() {
  const { backlog, loadingBacklog, backlogLoadError, error, refreshBacklog } =
    useProductOwnerData();
  const [specs, setSpecs] = useState<StorySpecs[]>([]);
  const [specsRevision, setSpecsRevision] = useState(0);
  const [specsLoading, setSpecsLoading] = useState(true);
  const [specsError, setSpecsError] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [reviewSpecs, setReviewSpecs] = useState<StorySpecs | null>(null);
  const [reviewSpecsError, setReviewSpecsError] = useState(false);
  const [verdict, setVerdict] = useState<QAReviewInput['verdict']>('pass');
  const [evidenceText, setEvidenceText] = useState('');
  const [findings, setFindings] = useState('');
  const [attempted, setAttempted] = useState(false);
  const [acRequired, setAcRequired] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(false);

  useEffect(() => {
    void refreshBacklog();
  }, [refreshBacklog]);

  useEffect(() => {
    let active = true;
    setSpecsLoading(true);
    void getAllStorySpecs()
      .then((result) => {
        if (active) {
          setSpecs(result);
          setSpecsError(false);
        }
      })
      .catch(() => {
        if (active) setSpecsError(true);
      })
      .finally(() => {
        if (active) setSpecsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [specsRevision]);

  useEffect(() => {
    if (selectedId === null) return;
    let active = true;
    void getStorySpecs(selectedId)
      .then((snapshot) => {
        if (active) setReviewSpecs(snapshot);
      })
      .catch(() => {
        if (active) setReviewSpecsError(true);
      });
    return () => {
      active = false;
    };
  }, [selectedId]);

  const qa = useMemo(() => deriveQa(backlog, specs), [backlog, specs]);
  const { awaitingReview, passed, failed, avgHoursInReview } = qa.metrics;
  const summary = [
    { label: 'Awaiting review', value: awaitingReview },
    { label: 'Passed', value: passed },
    { label: 'Failed', value: failed },
    {
      label: 'Avg time in review',
      value: avgHoursInReview === null ? '—' : `${Math.round(avgHoursInReview)}h`,
    },
  ];
  const stories = backlog
    .filter((story) => story.state === STORY_STATE.IN_REVIEW)
    .sort(
      (a, b) =>
        (a.priority || Infinity) - (b.priority || Infinity) ||
        a.identifier.localeCompare(b.identifier)
    );
  const selectedStory = backlog.find((s) => s.identifier === selectedId);
  const selectedSpec = reviewSpecs?.identifier === selectedId ? reviewSpecs : null;
  const resolvedCriteria = resolveAcceptanceCriteria(
    selectedSpec?.qa_story_description !== undefined
      ? selectedSpec.qa_story_description
      : selectedStory?.description,
    selectedSpec?.acceptance_criteria ?? ''
  );
  const validationError = attempted
    ? validateVerdict(verdict, parseEvidence(evidenceText), findings)
    : null;
  const reviewError = validationError ?? (submitError ? 'Could not submit the QA verdict.' : null);

  function refetchSpecs() {
    setSpecsRevision((r) => r + 1);
  }

  function refreshAll() {
    setSelectedId(null);
    void refreshBacklog();
    refetchSpecs();
  }

  function selectStory(identifier: string) {
    if (identifier === selectedId) return;
    setReviewSpecs(null);
    setReviewSpecsError(false);
    setSelectedId(identifier);
    setVerdict('pass');
    setEvidenceText('');
    setFindings('');
    setAttempted(false);
    setAcRequired(false);
    setSubmitError(false);
  }

  async function submitVerdict(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (
      selectedId === null ||
      !selectedSpec ||
      selectedSpec.qa_submission_token === null ||
      submitting
    )
      return;

    const evidence = parseEvidence(evidenceText);
    setAttempted(true);
    setAcRequired(false);
    setSubmitError(false);
    if (verdict === 'pass' && !resolvedCriteria.criteria) {
      setAcRequired(true);
      return;
    }
    if (validateVerdict(verdict, evidence, findings)) return;

    setSubmitting(true);
    try {
      await qaReview(selectedId, {
        verdict,
        findings: findings.trim(),
        evidence,
        submission_token: selectedSpec.qa_submission_token,
      });
    } catch {
      setSubmitError(true);
      return;
    } finally {
      setSubmitting(false);
    }

    setSelectedId(null);
    refetchSpecs();
    void refreshBacklog();
  }

  return (
    <>
      <StoriesNav />
      <PageHeader
        title="QA Review"
        description={`Stories in ${STORY_STATE.IN_REVIEW} awaiting Quality Analyst sign-off.`}
        actions={
          <Button
            className="min-h-11!"
            aria-busy={loadingBacklog}
            disabled={loadingBacklog}
            onClick={refreshAll}
          >
            Refresh
          </Button>
        }
      />
      <dl
        className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4"
        aria-busy={specsLoading}
      >
        {summary.map(({ label, value }) => (
          <Card key={label} className="min-w-0 break-words">
            <dt className="text-sm text-muted">{label}</dt>
            <dd className="text-xl font-semibold">{value}</dd>
          </Card>
        ))}
      </dl>
      {specsError && (
        <ErrorNote onRetry={refetchSpecs}>
          Could not load story specs. Metrics and the ledger may be incomplete.
        </ErrorNote>
      )}
      {backlogLoadError ? (
        <ErrorNote onRetry={refreshBacklog}>Could not load the backlog.</ErrorNote>
      ) : error ? (
        <ErrorNote onRetry={refreshBacklog}>A Backlog action failed.</ErrorNote>
      ) : null}
      {loadingBacklog && backlog.length === 0 ? (
        <Card>
          <Skeleton />
        </Card>
      ) : stories.length === 0 ? (
        backlogLoadError && backlog.length === 0 ? null : (
          <EmptyNote>No stories are awaiting QA review.</EmptyNote>
        )
      ) : (
        <ul className="space-y-3">
          {stories.map((story) => {
            const spec = specs.find((entry) => entry.identifier === story.identifier);
            const hasAc = Boolean(
              resolveAcceptanceCriteria(story.description, spec?.acceptance_criteria ?? '').criteria
            );
            const evidenceCount = (spec?.qa_evidence ?? spec?.test_evidence ?? []).length;

            return (
              <Card
                as="li"
                key={story.identifier}
                className="flex flex-col gap-2 sm:flex-row sm:justify-between"
              >
                <div className="min-w-0 space-y-2 break-words">
                  <h3 className="font-semibold">
                    <span className="break-all">{story.identifier}</span>:{' '}
                    <span className="break-words">{story.title}</span>
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    <Badge tone={STATE_TONE[STORY_STATE.IN_REVIEW]} size="md">
                      {STORY_STATE.IN_REVIEW}
                    </Badge>
                    <Badge tone={PRIORITY_TONE[story.priority ?? 0]} size="md">
                      {priorityLabel(story.priority)}
                    </Badge>
                    <Badge tone={hasAc ? 'success' : 'warning'} size="md">
                      {hasAc ? 'AC' : 'AC missing'}
                    </Badge>
                    <Badge tone="neutral" size="md">
                      {evidenceCount} evidence
                    </Badge>
                  </div>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
                    {story.parent && <p className="min-w-0">Main story: {story.parent}</p>}
                    {story.created_by && <p className="min-w-0">Created by: {story.created_by}</p>}
                    {story.assignee && <p className="min-w-0">Assignee: {story.assignee}</p>}
                  </div>
                </div>
                <div className="flex min-w-0 flex-wrap items-start gap-x-4 gap-y-2 break-words">
                  <Button
                    disabled={submitting || loadingBacklog}
                    onClick={() => selectStory(story.identifier)}
                  >
                    Review
                  </Button>
                  <Link
                    to={`/stories/backlog?story=${encodeURIComponent(story.identifier)}`}
                    className={linkClass}
                  >
                    Review in Backlog
                  </Link>
                  <Link
                    to={`/stories/${encodeURIComponent(story.identifier)}`}
                    className={linkClass}
                  >
                    View specs
                  </Link>
                </div>
              </Card>
            );
          })}
        </ul>
      )}
      {selectedId !== null && selectedStory?.state === STORY_STATE.IN_REVIEW && (
        <Card as="section" className="mt-4 min-w-0 space-y-3 break-words">
          <h3 className="font-semibold">{selectedId}</h3>
          {reviewSpecsError || selectedSpec?.qa_submission_token === null ? (
            <ErrorNote onRetry={refreshAll}>
              Could not load the current QA submission. Refresh and reopen the review.
            </ErrorNote>
          ) : !selectedSpec ? (
            <Skeleton />
          ) : resolvedCriteria.criteria ? (
            <p className="whitespace-pre-wrap break-words">{resolvedCriteria.criteria}</p>
          ) : null}
          <form onSubmit={(event) => void submitVerdict(event)}>
            <fieldset
              disabled={submitting || !selectedSpec || selectedSpec.qa_submission_token === null}
              className="min-w-0 space-y-3"
            >
              <legend className="sr-only">QA verdict</legend>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant={verdict === 'pass' ? 'primary' : 'outline'}
                  aria-pressed={verdict === 'pass'}
                  onClick={() => setVerdict('pass')}
                >
                  Pass
                </Button>
                <Button
                  variant={verdict === 'fail' ? 'primary' : 'outline'}
                  aria-pressed={verdict === 'fail'}
                  onClick={() => setVerdict('fail')}
                >
                  Send back
                </Button>
              </div>
              <div className="min-w-0 space-y-1">
                <p aria-hidden="true" className="text-sm font-medium">
                  {evidenceLabel}
                </p>
                <Textarea
                  aria-label={evidenceLabel}
                  value={evidenceText}
                  onChange={setEvidenceText}
                  placeholder="One URL per line, or comma-separated"
                  className="text-sm"
                />
              </div>
              <div className="min-w-0 space-y-1">
                <p aria-hidden="true" className="text-sm font-medium">
                  {findingsLabel}
                </p>
                <Textarea
                  aria-label={findingsLabel}
                  value={findings}
                  onChange={setFindings}
                  className="text-sm"
                />
              </div>
              {acRequired && (
                <p role="alert" className="break-words text-sm text-danger">
                  Acceptance criteria are required before QA sign-off.
                </p>
              )}
              {reviewError && (
                <p role="alert" className="break-words text-sm text-danger">
                  {reviewError}
                </p>
              )}
              <Button type="submit" variant="primary" disabled={submitting} aria-busy={submitting}>
                Submit verdict
              </Button>
            </fieldset>
          </form>
        </Card>
      )}
      <section className="mt-4 min-w-0 space-y-3">
        <h3 className="break-words font-semibold">QA ledger</h3>
        {qa.ledger.length === 0 ? (
          <EmptyNote>No QA verdicts recorded yet.</EmptyNote>
        ) : (
          <ul className="space-y-3">
            {qa.ledger.map(({ identifier, verdict, reviewer, reviewedAt, findings }) => {
              const reviewedDate = Date.parse(reviewedAt ?? '');
              const passed = verdict === 'pass';

              return (
                <Card as="li" key={identifier} className="min-w-0 space-y-2 break-words text-sm">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="min-w-0 font-mono">{identifier}</span>
                    <Badge tone={passed ? 'success' : 'danger'} size="md">
                      {passed ? 'Pass' : 'Fail'}
                    </Badge>
                  </div>
                  <p>Reviewer: {reviewer ?? '—'}</p>
                  <p>
                    Reviewed:{' '}
                    {Number.isFinite(reviewedDate) ? new Date(reviewedDate).toLocaleString() : '—'}
                  </p>
                  <p className="whitespace-pre-wrap break-words">{findings || 'No findings.'}</p>
                </Card>
              );
            })}
          </ul>
        )}
      </section>
    </>
  );
}
