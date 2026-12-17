import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Badge,
  Card,
  EmptyNote,
  ErrorNote,
  PageHeader,
  Skeleton,
  StoriesNav,
  StorySpecs,
} from '../components/ui';
import { toSpecDraft } from '../components/ui/StorySpecs';
import type { StorySpecValues } from '../components/ui';
import { useProductOwnerData } from '../context/ProductOwnerDataContext';
import { getStorySpecs, setStorySpecs } from '../lib/helios';
import { DONE_STATES, PRIORITY_TONE, STATE_TONE, priorityLabel } from '../lib/po';

export default function StoryDetailPage() {
  const { identifier } = useParams();
  const { backlog, loadingBacklog, backlogLoadError, refreshBacklog, loadDependencies } =
    useProductOwnerData();
  const [checkedIdentifier, setCheckedIdentifier] = useState<string>();
  const story = backlog.find((item) => item.identifier === identifier);
  const checking = checkedIdentifier !== identifier || loadingBacklog;

  useEffect(() => {
    let active = true;
    setCheckedIdentifier(undefined);
    void refreshBacklog().then(() => {
      if (active) setCheckedIdentifier(identifier);
    });
    return () => {
      active = false;
    };
  }, [identifier, refreshBacklog]);

  return (
    <>
      <StoriesNav />
      <PageHeader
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
      />
      {backlogLoadError && (
        <ErrorNote onRetry={refreshBacklog}>Could not load the backlog.</ErrorNote>
      )}
      {story ? (
        <div className="space-y-4">
          <Card className="space-y-3 break-words">
            <div className="flex flex-wrap gap-2">
              <Badge tone={STATE_TONE[story.state ?? '']} size="md">
                {story.state ?? 'No state'}
              </Badge>
              <Badge tone={PRIORITY_TONE[story.priority ?? 0]} size="md">
                {priorityLabel(story.priority)}
              </Badge>
            </div>
            <dl className="flex flex-wrap gap-x-4 gap-y-2 text-sm">
              {story.parent && (
                <div>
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
                <div>
                  <dt className="text-muted">Created by</dt>
                  <dd>{story.created_by}</dd>
                </div>
              )}
            </dl>
            {story.labels.length > 0 && (
              <ul aria-label="Story labels" className="flex flex-wrap gap-2">
                {story.labels.map((label) => (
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
              story.state === 'In Review' ||
              DONE_STATES.has(story.state ?? '')
            }
            loadDependencies={loadDependencies}
          />
        </div>
      ) : checking ? (
        <Card>
          <Skeleton />
        </Card>
      ) : !backlogLoadError ? (
        <EmptyNote>Story {identifier} was not found in the backlog.</EmptyNote>
      ) : null}
    </>
  );
}

function StorySpecsEditor({
  identifier,
  readOnly,
  loadDependencies,
}: {
  identifier: string;
  readOnly: boolean;
  loadDependencies: () => Promise<void>;
}) {
  const [draft, setDraft] = useState<StorySpecValues | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(false);

  useEffect(() => {
    let active = true;
    setLoadError(false);
    void getStorySpecs(identifier)
      .then((specs) => {
        if (active) setDraft(toSpecDraft(specs));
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
    </>
  );
}
