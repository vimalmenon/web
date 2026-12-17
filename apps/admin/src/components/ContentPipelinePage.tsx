import { useCallback, useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Lightbulb,
  Lock,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
  Unlock,
  Wand2,
} from 'lucide-react';
import {
  advanceItem,
  backItem,
  createIdea,
  deleteItem,
  enhanceItem,
  listItems,
  patchItem,
  reviseItem,
  suggestContentTopics,
  AUDIENCE_OPTIONS,
  PHASES,
  TONE_OPTIONS,
  type ContentFlow,
  type ContentItem,
} from '../lib/helios';
import {
  Badge,
  Button,
  Card,
  ClearableInput,
  EmptyNote,
  ErrorNote,
  Input,
  PageHeader,
  Select,
  Skeleton,
} from './ui';
import PhaseStepper from './PhaseStepper';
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
    <div className="mx-auto w-full">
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
        <h3 className="flex items-center gap-2 text-sm font-semibold">
          <Sparkles aria-hidden className="h-4 w-4 text-primary" />
          New {noun} — start as an idea
        </h3>

        <div className="mt-3 flex items-center gap-2">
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
          <ul className="mt-2 flex flex-wrap gap-2">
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

        <div className="mt-4 flex flex-wrap gap-4 text-sm">
          <label className="flex items-center gap-2">
            <span className="text-xs text-muted">Audience</span>
            <Select
              value={audience}
              onChange={setAudience}
              options={AUDIENCE_OPTIONS}
              aria-label="Audience"
              className="w-36"
            />
          </label>
          <label className="flex items-center gap-2">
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

      <div className="mb-3 mt-6 flex flex-wrap items-center gap-3">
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
            <ContentCard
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

function ContentCard({
  flow,
  item,
  draftLabel,
  defaultLength,
  onUpdate,
  onDelete,
}: {
  flow: ContentFlow;
  item: ContentItem;
  draftLabel: string;
  defaultLength: string;
  onUpdate: (item: ContentItem) => void;
  onDelete: (id: string) => void;
}) {
  const [draft, setDraft] = useState(item.draft ?? '');
  const [length, setLength] = useState(item.length ?? '');
  const [scope, setScope] = useState('');
  const [enhanceInstr, setEnhanceInstr] = useState('');
  const [keep, setKeep] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setDraft(item.draft ?? '');
  }, [item.draft]);

  useEffect(() => {
    setLength(item.length ?? '');
  }, [item.length]);

  const run = async (key: string, fn: () => Promise<ContentItem>) => {
    setBusy(key);
    try {
      onUpdate(await fn());
    } catch {
      /* ignore — card stays as-is */
    } finally {
      setBusy(null);
    }
  };

  const toggleKeep = (title: string) => {
    setKeep((prev) => {
      const next = new Set(prev);
      if (next.has(title)) next.delete(title);
      else next.add(title);
      return next;
    });
  };

  const dump = async () => {
    try {
      await deleteItem(flow, item.id);
    } catch {
      /* ignore */
    }
    onDelete(item.id);
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(draft);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* ignore */
    }
  };

  const handleAdvance = () => {
    void run('advance', async () => {
      if (item.phase === 'outline' && length !== (item.length ?? '')) {
        await patchItem(flow, item.id, { length });
      }
      return await advanceItem(flow, item.id);
    });
  };

  const idx = PHASES.indexOf(item.phase as (typeof PHASES)[number]);
  const prevPhase = idx > 0 ? PHASES[idx - 1] : null;

  const meta = item.metadata;

  return (
    <li className="rounded-card border border-border bg-surface p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-foreground">{item.topic}</p>
          <div className="mt-1 flex flex-wrap items-center gap-1.5">
            <Badge tone="primary">{item.phase}</Badge>
            {item.audience && item.audience !== 'general' && (
              <Badge tone="info">{item.audience}</Badge>
            )}
            {item.tone && item.tone !== 'professional' && <Badge tone="neutral">{item.tone}</Badge>}
          </div>
        </div>
        <Button variant="ghost" size="sm" onClick={() => void dump()}>
          <Trash2 aria-hidden className="h-3.5 w-3.5" />
          Dump
        </Button>
      </div>

      {item.angle && <p className="mt-2 text-xs text-muted">Angle: {item.angle}</p>}

      <div className="mt-3">
        <PhaseStepper
          current={item.phase}
          busy={busy !== null}
          onAdvance={() => void handleAdvance()}
          onBack={() => {
            if (prevPhase) void run('back', () => backItem(flow, item.id, prevPhase));
          }}
        />
      </div>

      {item.phase === 'outline' && (
        <div className="mt-3">
          <label className="text-xs font-semibold uppercase tracking-wide text-muted">Length</label>
          <Input
            type="text"
            value={length}
            onChange={(e) => setLength(e.target.value)}
            placeholder={defaultLength}
            className="mt-1 w-full"
          />
          <p className="mt-1 text-xs text-muted">
            Set the target length before advancing to draft (leave empty for the default).
          </p>
        </div>
      )}

      {item.brief && (
        <div className="mt-3 rounded border border-border bg-surface-muted p-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">Research brief</p>
          {item.brief.key_facts && (
            <p className="mt-1 whitespace-pre-wrap break-words text-sm text-foreground">
              {item.brief.key_facts}
            </p>
          )}
          {item.brief.angle && (
            <p className="mt-1 text-sm text-foreground">
              <span className="text-muted">Angle:</span> {item.brief.angle}
            </p>
          )}
          {item.brief.unique && (
            <p className="mt-1 text-sm text-foreground">
              <span className="text-muted">Unique:</span> {item.brief.unique}
            </p>
          )}
        </div>
      )}

      {item.outline.length > 0 && (
        <div className="mt-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">Outline</p>
          <ul className="mt-1.5 space-y-1">
            {item.outline.map((s) => (
              <li
                key={s.title}
                className="flex items-center justify-between rounded border border-border bg-surface-muted px-2.5 py-1.5"
              >
                <span className="text-sm text-foreground">{s.title}</span>
                {item.phase === 'revise' && (
                  <button
                    type="button"
                    onClick={() => toggleKeep(s.title)}
                    className="flex items-center gap-1 rounded px-1.5 py-0.5 text-xs text-muted hover:text-foreground"
                  >
                    {keep.has(s.title) ? (
                      <>
                        <Lock aria-hidden className="h-3 w-3" /> Keep
                      </>
                    ) : (
                      <>
                        <Unlock aria-hidden className="h-3 w-3" /> Free
                      </>
                    )}
                  </button>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      {item.draft && (
        <div className="mt-3">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold uppercase tracking-wide text-muted">
              {draftLabel}
            </label>
            <button
              type="button"
              onClick={() => void copy()}
              className="flex items-center gap-1 rounded border border-border px-2 py-1 text-xs text-muted transition-colors hover:text-foreground"
            >
              <Copy aria-hidden className="h-3 w-3" />
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            rows={14}
            className="mt-1 w-full rounded border border-border bg-surface px-3 py-2 font-mono text-sm leading-relaxed text-foreground focus:border-primary focus:outline-none"
          />
        </div>
      )}

      {meta && (
        <div className="mt-3 space-y-2 border-t border-border pt-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">Metadata</p>
          {meta.title && <p className="text-sm font-semibold text-foreground">{meta.title}</p>}
          {meta.titles && meta.titles.length > 0 && (
            <ul className="space-y-1">
              {meta.titles.map((t) => (
                <li key={t} className="text-sm text-foreground">
                  {t}
                </li>
              ))}
            </ul>
          )}
          {meta.description && (
            <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-foreground">
              {meta.description}
            </p>
          )}
          {meta.tags && meta.tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {meta.tags.map((t) => (
                <Badge key={t} tone="neutral">
                  {t}
                </Badge>
              ))}
            </div>
          )}
          {meta.slug && <p className="text-sm text-muted">/{meta.slug}</p>}
          {meta.chapters && meta.chapters.length > 0 && (
            <ul className="space-y-1">
              {meta.chapters.map((c) => (
                <li key={`${c.time}-${c.title}`} className="flex gap-3 text-sm">
                  <span className="shrink-0 font-mono text-muted">{c.time}</span>
                  <span className="text-foreground">{c.title}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {item.sources.length > 0 && (
        <div className="mt-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">Sources</p>
          <ul className="mt-1.5 space-y-1">
            {item.sources.map((s) => (
              <li key={s.url}>
                <a
                  href={s.url}
                  target="_blank"
                  rel="noreferrer"
                  className="text-sm text-primary hover:underline"
                >
                  {s.title}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}

      {item.phase === 'revise' && (
        <div className="mt-3 space-y-2 border-t border-border pt-3">
          <div className="flex items-center gap-2">
            <ClearableInput
              value={scope}
              onChange={setScope}
              placeholder="Change scope (e.g. narrow to just the cost comparison)"
              className="px-3 py-2"
            />
            <Button
              variant="outline"
              size="sm"
              disabled={busy !== null}
              onClick={() => void run('revise', () => reviseItem(flow, item.id, scope, [...keep]))}
            >
              {busy === 'revise' ? '…' : 'Revise'}
            </Button>
          </div>
          <div className="flex items-center gap-2">
            <ClearableInput
              value={enhanceInstr}
              onChange={setEnhanceInstr}
              placeholder="Enhance (e.g. make the hook punchier)"
              className="px-3 py-2"
            />
            <Button
              variant="outline"
              size="sm"
              disabled={busy !== null}
              onClick={() => void run('enhance', () => enhanceItem(flow, item.id, enhanceInstr))}
            >
              <Wand2 aria-hidden className="h-3.5 w-3.5" />
              {busy === 'enhance' ? '…' : 'Enhance'}
            </Button>
          </div>
        </div>
      )}

      {item.draft && (
        <div className="mt-3 flex gap-2 border-t border-border pt-3">
          <Button
            variant="primary"
            size="sm"
            disabled={busy !== null}
            onClick={() => void run('save', () => patchItem(flow, item.id, { draft }))}
          >
            <Check aria-hidden className="h-3.5 w-3.5" />
            {busy === 'save' ? '…' : 'Save edits'}
          </Button>
        </div>
      )}
    </li>
  );
}

// TODO(a11y-contrast, COM-2141): WCAG AA contrast / colour-only audit of
// ContentPipelinePage.tsx (audit 2026-12-18). Contrast failures:
// - `text-muted` #64748b on `bg-surface-muted` #e2e8f0 = 3.86:1 (< 4.5:1) for
//   suggestion chip buttons (`bg-surface-muted ... text-muted`, line ~192),
//   the research brief panel labels/values (lines ~429-445), and the outline
//   Keep/Free control on the `bg-surface-muted` row (line ~456-463).
// - `border-border` #e2e8f0 on `bg-surface` #ffffff = 1.23:1 and on
//   `bg-surface-muted` #e2e8f0 = 1.07:1 (< 3:1 UI boundary) for cards, chips
//   and inputs.
// Passing: text-primary #0e7490 on bg-surface 5.36:1, text-foreground 17.85:1,
// text-muted on bg-surface 4.76:1, Badge tone text >= 4.68:1.
// Colour-only signalling: none found — phase/audience/tone Badges carry text
// labels; icons are decorative aria-hidden.
