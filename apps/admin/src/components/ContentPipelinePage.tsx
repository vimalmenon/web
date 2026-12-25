import { useCallback, useEffect, useState } from 'react';
import { Lightbulb, Plus, RefreshCw, Sparkles } from 'lucide-react';
import {
  createIdea,
  listItems,
  suggestContentTopics,
  AUDIENCE_OPTIONS,
  PHASES,
  TONE_OPTIONS,
  type ContentFlow,
  type ContentItem,
} from '../lib/helios';
import {
  Button,
  Card,
  ClearableInput,
  EmptyNote,
  ErrorNote,
  PageHeader,
  Select,
  Skeleton,
} from './ui';
import { ContentItemCard } from './ContentItemCard';
import WorkflowStepsPanel from './WorkflowStepsPanel';

interface ContentPipelinePageProps {
  flow: ContentFlow;
  noun: string;
  draftLabel: string;
  defaultLength: string;
  anglePlaceholder: string;
}

/**
 * Shared phased content pipeline page. Both the Blog Writer and the YouTube
 * Script Writer drive the same Idea → Research → Outline → Draft → Revise →
 * Ready → Done flow; only the labels and defaults differ. The owner advances
 * one phase at a time via the stepper.
 */
export default function ContentPipelinePage({
  flow,
  noun,
  draftLabel,
  defaultLength,
  anglePlaceholder,
}: ContentPipelinePageProps) {
  const [topic, setTopic] = useState('');
  const [angle, setAngle] = useState('');
  const [audience, setAudience] = useState('general');
  const [tone, setTone] = useState('professional');

  const [items, setItems] = useState<ContentItem[]>([]);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [phaseFilter, setPhaseFilter] = useState('all');
  const [loading, setLoading] = useState(false);
  const [loadingTopics, setLoadingTopics] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      setItems(await listItems(flow));
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [flow]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const updateItem = (updated: ContentItem) => {
    setItems((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
  };

  const removeItem = (id: string) => {
    setItems((prev) => prev.filter((i) => i.id !== id));
  };

  const submit = async () => {
    const t = topic.trim();
    if (!t || submitting) return;
    setSubmitting(true);
    setError(false);
    try {
      await createIdea(flow, t, { angle, audience, tone });
      setTopic('');
      setAngle('');
      await refresh();
    } catch {
      setError(true);
    } finally {
      setSubmitting(false);
    }
  };

  const onSuggest = async () => {
    setLoadingTopics(true);
    setError(false);
    try {
      setSuggestions(await suggestContentTopics(flow));
    } catch {
      setError(true);
    } finally {
      setLoadingTopics(false);
    }
  };

  const filtered = phaseFilter === 'all' ? items : items.filter((i) => i.phase === phaseFilter);

  const title = flow === 'blog' ? 'Blog Writer' : 'YouTube Script';

  return (
    <div className="mx-auto w-full md:px-1 lg:px-2">
      <PageHeader
        title={title}
        description={`AI ${noun} — collect an idea, then research, outline, draft, revise, and finish, one phase at a time.`}
        actions={
          <Button variant="outline" size="sm" onClick={() => void refresh()} disabled={loading}>
            <RefreshCw aria-hidden className="h-3.5 w-3.5" />
            Refresh
          </Button>
        }
      />

      {error && <ErrorNote>Could not reach the content backend.</ErrorNote>}

      <Card>
        <h3 className="flex flex-wrap items-center gap-2 text-sm font-semibold sm:gap-3">
          <Sparkles aria-hidden className="h-4 w-4 text-primary" />
          New {noun} — start as an idea
        </h3>

        <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
          <ClearableInput
            value={topic}
            onChange={setTopic}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                void submit();
              }
            }}
            placeholder="Topic (e.g. Kubernetes on a Raspberry Pi homelab)"
            aria-label="Topic"
            className="px-4 py-2.5"
          />
          <Button
            variant="outline"
            size="sm"
            onClick={() => void onSuggest()}
            disabled={loadingTopics}
          >
            <Lightbulb aria-hidden className="h-3.5 w-3.5" />
            {loadingTopics ? '…' : 'Suggest'}
          </Button>
        </div>

        {suggestions.length > 0 && (
          <ul className="mt-2 flex flex-wrap gap-1 sm:gap-1.5 sm:gap-2">
            {suggestions.map((s) => (
              <li key={s}>
                <button
                  type="button"
                  onClick={() => {
                    setTopic(s);
                    setSuggestions([]);
                  }}
                  className="rounded border border-border bg-surface-muted px-2.5 py-1 text-xs text-muted transition-colors hover:text-foreground"
                >
                  {s}
                </button>
              </li>
            ))}
          </ul>
        )}

        <div className="mt-4">
          <label className="text-xs font-medium text-muted">Angle / scope (optional)</label>
          <ClearableInput
            value={angle}
            onChange={setAngle}
            placeholder={anglePlaceholder}
            aria-label="Angle"
            className="mt-1 px-3 py-2"
          />
        </div>

        <div className="mt-4 flex flex-col gap-2 text-sm sm:flex-row sm:flex-wrap sm:gap-4 md:gap-6">
          <label className="flex flex-wrap items-center gap-2 sm:gap-3">
            <span className="text-xs text-muted">Audience</span>
            <Select
              value={audience}
              onChange={setAudience}
              options={AUDIENCE_OPTIONS}
              aria-label="Audience"
              className="w-36"
            />
          </label>
          <label className="flex flex-wrap items-center gap-2 sm:gap-3">
            <span className="text-xs text-muted">Tone</span>
            <Select
              value={tone}
              onChange={setTone}
              options={TONE_OPTIONS}
              aria-label="Tone"
              className="w-32"
            />
          </label>
        </div>

        <div className="mt-4">
          <Button
            variant="primary"
            onClick={() => void submit()}
            disabled={submitting || !topic.trim()}
          >
            <Plus aria-hidden className="h-4 w-4" />
            {submitting ? 'Creating…' : 'Create idea'}
          </Button>
        </div>
      </Card>

      {flow === 'script' && (
        <Card className="mt-6">
          <details>
            <summary className="cursor-pointer text-sm font-semibold">
              Workflow steps — configure the actions for each script-generation step
            </summary>
            <div className="mt-4">
              <WorkflowStepsPanel />
            </div>
          </details>
        </Card>
      )}

      <div className="mb-3 mt-6 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
        <Select
          value={phaseFilter}
          onChange={setPhaseFilter}
          options={['all', ...PHASES]}
          aria-label="Phase filter"
          className="w-36"
        />
        <span className="text-xs text-muted">
          {filtered.length} of {items.length}
        </span>
      </div>

      {loading ? (
        <Skeleton rows={3} />
      ) : filtered.length === 0 ? (
        <EmptyNote>No {noun}s yet. Start one above.</EmptyNote>
      ) : (
        <ul className="space-y-3">
          {filtered.map((item) => (
            <ContentItemCard
              key={item.id}
              flow={flow}
              item={item}
              draftLabel={draftLabel}
              defaultLength={defaultLength}
              onUpdate={updateItem}
              onDelete={removeItem}
            />
          ))}
        </ul>
      )}
    </div>
  );
}

// WCAG AA contrast verified (COM-4035): palette tokens and solid tone borders meet AA (normal text >= 4.5:1; UI boundaries >= 3:1).
