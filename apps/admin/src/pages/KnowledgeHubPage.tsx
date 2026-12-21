import { ChevronDown, ChevronUp } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import {
  Badge,
  Button,
  Card,
  EmptyNote,
  ErrorNote,
  Input,
  PageHeader,
  Skeleton,
  Textarea,
} from '../components/ui';
import { listHubKnowledge, publishHubKnowledge } from '../lib/hubKnowledge';
import type { HubKnowledgeItem, HubPublishRequest } from '../lib/hubKnowledge';

export default function KnowledgeHubPage() {
  const [items, setItems] = useState<HubKnowledgeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [publishing, setPublishing] = useState(false);
  const [publishError, setPublishError] = useState('');
  const [publishSuccess, setPublishSuccess] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const loaded = await listHubKnowledge();
      // Keep items published locally while the browse request was pending or failed.
      setItems((prev) => [
        ...prev,
        ...loaded.filter((item) => !prev.some(({ id }) => id === item.id)),
      ]);
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : String(error));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function publish() {
    if (publishing) return;
    setPublishSuccess('');
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setPublishError('Title is required.');
      return;
    }

    setPublishError('');
    setPublishing(true);
    const payload: HubPublishRequest = {
      title: trimmedTitle,
      content: content.trim(),
      tags: tagsInput
        .split(',')
        .map((tag) => tag.trim())
        .filter(Boolean),
    };
    try {
      const created = await publishHubKnowledge(payload);
      setItems((prev) => [created, ...prev.filter((item) => item.id !== created.id)]);
      setTitle('');
      setContent('');
      setTagsInput('');
      setPublishSuccess(`Published ${created.title || payload.title}.`);
    } catch (error) {
      setPublishError(error instanceof Error ? error.message : String(error));
    } finally {
      setPublishing(false);
    }
  }

  return (
    <main className="w-full max-w-full min-w-0 space-y-4">
      <PageHeader
        title="Knowledge Hub"
        description="Browse and publish hub knowledge in one place."
      />

      <Card as="section" aria-labelledby="knowledge-browse-heading" className="min-w-0 space-y-3">
        <h2 id="knowledge-browse-heading" className="text-lg font-semibold">
          Browse knowledge
        </h2>
        {loading ? (
          <Skeleton rows={3} label="Loading knowledge items" />
        ) : loadError ? (
          <ErrorNote onRetry={() => void load()}>{loadError}</ErrorNote>
        ) : items.length === 0 ? (
          <EmptyNote>No hub knowledge yet. Publish the first item below.</EmptyNote>
        ) : (
          <ul className="w-full max-w-full min-w-0 space-y-3">
            {items.map((item) => {
              const expanded = expandedId === item.id;
              const contentId = `hub-content-${item.id}`;
              const rawDate = item.updated_at ?? item.created_at;
              const date =
                rawDate && /^\d{4}-\d{2}-\d{2}(?:T|\s|$)/.test(rawDate)
                  ? rawDate.slice(0, 10)
                  : rawDate || 'Unknown date';
              const Chevron = expanded ? ChevronUp : ChevronDown;
              return (
                <Card as="li" key={item.id} className="w-full max-w-full min-w-0">
                  <button
                    type="button"
                    aria-expanded={expanded}
                    aria-controls={contentId}
                    aria-label={`${expanded ? 'Hide' : 'Show'} content for ${item.title}`}
                    className="flex min-h-11 w-full min-w-0 items-center justify-between gap-2 rounded text-left focus-visible:ring-2 focus-visible:ring-primary"
                    onClick={() => setExpandedId(expanded ? null : item.id)}
                  >
                    <span className="min-w-0 break-words wrap-anywhere text-left font-medium">
                      {item.title}
                    </span>
                    <span className="flex shrink-0 items-center gap-1 text-xs text-muted">
                      {expanded ? 'Hide content' : 'Show content'}
                      <Chevron aria-hidden="true" className="size-4" />
                    </span>
                  </button>
                  <div className="mt-2 flex min-w-0 flex-wrap gap-2">
                    {item.tags?.length ? (
                      item.tags.map((tag, index) => (
                        <Badge key={`${tag}-${index}`} wrap>
                          {tag}
                        </Badge>
                      ))
                    ) : (
                      <span className="text-xs text-muted">No tags</span>
                    )}
                  </div>
                  <div className="mt-2 flex min-w-0 flex-wrap gap-x-3 gap-y-1 break-words wrap-anywhere text-xs text-muted">
                    <span>By {item.author || 'Unknown author'}</span>
                    <span>Updated {date}</span>
                  </div>
                  {expanded && (
                    <div
                      id={contentId}
                      className="mt-3 min-w-0 whitespace-pre-wrap break-words wrap-anywhere text-sm text-muted"
                    >
                      {item.content || 'No content provided.'}
                    </div>
                  )}
                </Card>
              );
            })}
          </ul>
        )}
      </Card>

      <Card as="section" aria-labelledby="knowledge-publish-heading" className="min-w-0 space-y-3">
        <h2 id="knowledge-publish-heading" className="text-lg font-semibold">
          Publish knowledge
        </h2>
        <form
          noValidate
          className="flex min-w-0 flex-col gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            void publish();
          }}
        >
          <fieldset disabled={publishing} className="flex min-w-0 flex-col gap-3">
            <div className="flex min-w-0 flex-col gap-1">
              <label htmlFor="hub-title" className="text-sm font-medium">
                Title
              </label>
              <Input
                id="hub-title"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                required
                aria-required="true"
                placeholder="e.g. Design review runbook"
              />
            </div>
            <div className="flex min-w-0 flex-col gap-1">
              <label htmlFor="hub-content" className="text-sm font-medium">
                Content
              </label>
              <Textarea
                id="hub-content"
                value={content}
                onChange={setContent}
                placeholder="Write the knowledge content"
              />
            </div>
            <div className="flex min-w-0 flex-col gap-1">
              <label htmlFor="hub-tags" className="text-sm font-medium">
                Tags
              </label>
              <span id="hub-tags-help" className="text-xs text-muted">
                Comma-separated
              </span>
              <Input
                id="hub-tags"
                value={tagsInput}
                onChange={(event) => setTagsInput(event.target.value)}
                placeholder="Design, Accessibility, Process"
                aria-describedby="hub-tags-help"
              />
            </div>
          </fieldset>
          {publishError && <ErrorNote onRetry={() => void publish()}>{publishError}</ErrorNote>}
          {publishSuccess && (
            <p role="status" className="break-words text-sm text-success-dark">
              {publishSuccess}
            </p>
          )}
          <Button
            type="submit"
            variant="primary"
            disabled={publishing}
            aria-busy={publishing}
            className="w-full sm:w-auto sm:self-start"
          >
            {publishing ? 'Publishing…' : 'Publish'}
          </Button>
        </form>
      </Card>
    </main>
  );
}
