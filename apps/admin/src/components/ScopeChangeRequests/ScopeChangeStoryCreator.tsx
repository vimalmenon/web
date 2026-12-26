import { Button, Card, ErrorNote, Input, Select, Textarea } from '../ui';

type StoryDraft = { key: number; title: string; description: string; priority: number };

const priorityOptions = [
  { value: '1', label: '1 — Urgent' },
  { value: '2', label: '2 — High' },
  { value: '3', label: '3 — Medium' },
  { value: '4', label: '4 — Low' },
];

export function ScopeChangeStoryCreator({
  requestId,
  storyDrafts,
  creatingStories,
  storyError,
  storiesValid,
  mutationPending,
  onAddDraft,
  onRemoveDraft,
  onUpdateDraft,
  onSubmit,
}: {
  requestId: string;
  storyDrafts: StoryDraft[];
  creatingStories: boolean;
  storyError: string | null;
  storiesValid: boolean;
  mutationPending: boolean;
  onAddDraft: () => void;
  onRemoveDraft: (key: number) => void;
  onUpdateDraft: (key: number, fields: Partial<Omit<StoryDraft, 'key'>>) => void;
  onSubmit: () => void;
}) {
  return (
    <Card className="min-w-0">
      <h3 className="break-words text-base font-semibold">Create backlog stories</h3>
      <p className="mt-1 break-words text-sm text-muted">
        Create one or more backlog stories from this approved scope change. Each story links back to{' '}
        {requestId}.
      </p>
      <fieldset disabled={mutationPending} className="mt-3 min-w-0 space-y-3">
        {storyDrafts.map((draft, index) => (
          <div
            key={draft.key}
            className="min-w-0 space-y-2 rounded-lg border border-border bg-surface-muted/20 p-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-sm font-semibold">Story {index + 1}</h4>
              {storyDrafts.length > 1 && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="w-full sm:w-auto"
                  aria-label={`Remove story ${index + 1}`}
                  onClick={() => onRemoveDraft(draft.key)}
                >
                  Remove
                </Button>
              )}
            </div>
            <label htmlFor={`scope-story-title-${draft.key}`} className="block text-sm font-medium">
              Title
            </label>
            <Input
              id={`scope-story-title-${draft.key}`}
              value={draft.title}
              onChange={(event: React.ChangeEvent<HTMLInputElement>) =>
                onUpdateDraft(draft.key, { title: event.target.value })
              }
              placeholder="Story title"
              className="w-full min-w-0"
            />
            <label
              htmlFor={`scope-story-description-${draft.key}`}
              className="block text-sm font-medium"
            >
              Description
            </label>
            <Textarea
              id={`scope-story-description-${draft.key}`}
              value={draft.description}
              onChange={(description: string) => onUpdateDraft(draft.key, { description })}
              placeholder="Description (optional)"
              className="py-2 pl-3"
            />
            <label
              htmlFor={`scope-story-priority-${draft.key}`}
              className="block text-sm font-medium"
            >
              Priority
            </label>
            <Select
              id={`scope-story-priority-${draft.key}`}
              value={String(draft.priority)}
              onChange={(priority: string) =>
                onUpdateDraft(draft.key, { priority: Number(priority) })
              }
              options={priorityOptions}
              className="w-full sm:w-auto"
            />
          </div>
        ))}
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
          <Button variant="outline" className="w-full sm:w-auto" onClick={onAddDraft}>
            Add another story
          </Button>
          <Button
            variant="primary"
            className="w-full sm:w-auto"
            disabled={!storiesValid || mutationPending}
            onClick={onSubmit}
          >
            {creatingStories ? 'Creating…' : 'Create backlog stories'}
          </Button>
        </div>
      </fieldset>
      {storyError && (
        <div className="mt-3">
          <ErrorNote>{storyError}</ErrorNote>
        </div>
      )}
    </Card>
  );
}
