import { useCallback, useEffect, useState } from 'react';
import {
  Check,
  Clapperboard,
  Copy,
  Lightbulb,
  Lock,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
  Unlock,
  Wand2,
  X,
} from 'lucide-react';
import {
  deleteScriptJob,
  enhanceScript,
  listScriptJobs,
  markScriptDone,
  patchScriptJob,
  reviseScript,
  submitScriptJob,
  suggestTopics,
  type ScriptJob,
} from '../lib/helios';
import {
  Badge,
  Button,
  Card,
  EmptyNote,
  ErrorNote,
  PageHeader,
  Skeleton,
  type Tone,
} from '../components/ui';

const STATUS_TONE: Record<string, Tone> = {
  queued: 'neutral',
  researching: 'info',
  outlining: 'info',
  writing: 'info',
  finalizing: 'info',
  ready: 'primary',
  done: 'success',
  failed: 'danger',
};

const RUNNING = new Set(['queued', 'researching', 'outlining', 'writing', 'finalizing']);

const FILTERS = [
  ['all', 'All'],
  ['running', 'Running'],
  ['ready', 'Ready'],
  ['done', 'Done'],
  ['failed', 'Failed'],
] as const;

export default function ScriptWriterPage() {
  const [topic, setTopic] = useState('');
  const [focusPoints, setFocusPoints] = useState<string[]>([]);
  const [focusInput, setFocusInput] = useState('');
  const [audience, setAudience] = useState('general');
  const [length, setLength] = useState('8-10 minutes');
  const [tone, setTone] = useState('professional');

  const [jobs, setJobs] = useState<ScriptJob[]>([]);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [statusFilter, setStatusFilter] = useState<'all' | 'running' | 'ready' | 'done' | 'failed'>(
    'all'
  );
  const [loadingJobs, setLoadingJobs] = useState(false);
  const [loadingTopics, setLoadingTopics] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(false);

  const refreshJobs = useCallback(async () => {
    setLoadingJobs(true);
    setError(false);
    try {
      setJobs(await listScriptJobs());
    } catch {
      setError(true);
    } finally {
      setLoadingJobs(false);
    }
  }, []);

  useEffect(() => {
    void refreshJobs();
  }, [refreshJobs]);

  const updateJob = (updated: ScriptJob) => {
    setJobs((prev) => prev.map((j) => (j.id === updated.id ? updated : j)));
  };

  const removeJob = (id: string) => {
    setJobs((prev) => prev.filter((j) => j.id !== id));
  };

  const submit = async () => {
    const t = topic.trim();
    if (!t || submitting) return;
    setSubmitting(true);
    setError(false);
    try {
      await submitScriptJob(t, { focusPoints, audience, length, tone });
      setTopic('');
      setFocusPoints([]);
      await refreshJobs();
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
      setSuggestions(await suggestTopics());
    } catch {
      setError(true);
    } finally {
      setLoadingTopics(false);
    }
  };

  const addFocus = () => {
    const v = focusInput.trim();
    if (!v) return;
    setFocusPoints((prev) => (prev.includes(v) ? prev : [...prev, v]));
    setFocusInput('');
  };

  const filtered = jobs.filter((j) => {
    if (statusFilter === 'running') return RUNNING.has(j.status);
    if (statusFilter === 'ready') return j.status === 'ready';
    if (statusFilter === 'done') return j.status === 'done';
    if (statusFilter === 'failed') return j.status === 'failed';
    return true;
  });

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        title="YouTube Script"
        description="AI scriptwriter — research, write, and refine a full narration plus metadata."
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={() => void refreshJobs()}
            disabled={loadingJobs}
          >
            <RefreshCw aria-hidden className="h-3.5 w-3.5" />
            Refresh
          </Button>
        }
      />

      {error && <ErrorNote>Could not reach the script backend.</ErrorNote>}

      <Card>
        <h3 className="flex items-center gap-2 text-sm font-semibold">
          <Sparkles aria-hidden className="h-4 w-4 text-primary" />
          New script
        </h3>

        <div className="mt-3 flex items-center gap-2">
          <input
            type="text"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="Topic (e.g. Kubernetes on a Raspberry Pi homelab)"
            aria-label="Topic"
            className="min-w-0 flex-1 rounded-card border border-border bg-surface px-4 py-2.5 text-sm text-foreground placeholder:text-muted focus:border-primary focus:outline-none"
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
          <label className="text-xs font-medium text-muted">Focus points</label>
          <div className="mt-1 flex items-center gap-2">
            <input
              type="text"
              value={focusInput}
              onChange={(e) => setFocusInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addFocus();
                }
              }}
              placeholder="e.g. cost savings, security, real examples"
              aria-label="Add focus point"
              className="min-w-0 flex-1 rounded-card border border-border bg-surface px-3 py-2 text-sm text-foreground placeholder:text-muted focus:border-primary focus:outline-none"
            />
            <Button variant="outline" size="sm" onClick={addFocus}>
              <Plus aria-hidden className="h-3.5 w-3.5" />
              Add
            </Button>
          </div>
          {focusPoints.length > 0 && (
            <ul className="mt-2 flex flex-wrap gap-2">
              {focusPoints.map((p) => (
                <li
                  key={p}
                  className="flex items-center gap-1 rounded-full border border-primary/40 bg-primary/5 px-2.5 py-0.5 text-xs text-primary"
                >
                  {p}
                  <button
                    type="button"
                    onClick={() => setFocusPoints((prev) => prev.filter((x) => x !== p))}
                    aria-label={`Remove ${p}`}
                  >
                    <X aria-hidden className="h-3 w-3" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="mt-4 flex flex-wrap gap-4 text-sm">
          <label className="flex items-center gap-2">
            <span className="text-xs text-muted">Audience</span>
            <input
              type="text"
              value={audience}
              onChange={(e) => setAudience(e.target.value)}
              className="w-32 rounded border border-border bg-surface px-2 py-1 text-sm text-foreground focus:border-primary focus:outline-none"
            />
          </label>
          <label className="flex items-center gap-2">
            <span className="text-xs text-muted">Length</span>
            <input
              type="text"
              value={length}
              onChange={(e) => setLength(e.target.value)}
              className="w-36 rounded border border-border bg-surface px-2 py-1 text-sm text-foreground focus:border-primary focus:outline-none"
            />
          </label>
          <label className="flex items-center gap-2">
            <span className="text-xs text-muted">Tone</span>
            <input
              type="text"
              value={tone}
              onChange={(e) => setTone(e.target.value)}
              className="w-32 rounded border border-border bg-surface px-2 py-1 text-sm text-foreground focus:border-primary focus:outline-none"
            />
          </label>
        </div>

        <div className="mt-4">
          <Button
            variant="primary"
            onClick={() => void submit()}
            disabled={submitting || !topic.trim()}
          >
            <Clapperboard aria-hidden className="h-4 w-4" />
            {submitting ? 'Starting…' : 'Start script'}
          </Button>
        </div>
      </Card>

      <div className="mb-3 mt-6 flex flex-wrap items-center gap-3">
        <div className="flex gap-1 rounded-card border border-border bg-surface p-1">
          {FILTERS.map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => setStatusFilter(value)}
              className={`rounded px-3 py-1.5 text-sm font-medium transition-colors ${
                statusFilter === value
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted hover:text-foreground'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <span className="text-xs text-muted">
          {filtered.length} of {jobs.length}
        </span>
      </div>

      {loadingJobs ? (
        <Skeleton rows={3} />
      ) : filtered.length === 0 ? (
        <EmptyNote>No scripts yet. Start one above.</EmptyNote>
      ) : (
        <ul className="space-y-3">
          {filtered.map((job) => (
            <JobCard key={job.id} job={job} onUpdate={updateJob} onDelete={removeJob} />
          ))}
        </ul>
      )}
    </div>
  );
}

function JobCard({
  job,
  onUpdate,
  onDelete,
}: {
  job: ScriptJob;
  onUpdate: (job: ScriptJob) => void;
  onDelete: (id: string) => void;
}) {
  const [script, setScript] = useState(job.script ?? '');
  const [title, setTitle] = useState(job.metadata?.titles?.[0] ?? '');
  const [description, setDescription] = useState(job.metadata?.description ?? '');
  const [keep, setKeep] = useState<Set<string>>(new Set());
  const [scope, setScope] = useState('');
  const [enhance, setEnhance] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  useEffect(() => {
    setScript(job.script ?? '');
    setTitle(job.metadata?.titles?.[0] ?? '');
    setDescription(job.metadata?.description ?? '');
    setKeep(new Set());
    setScope('');
    setEnhance('');
  }, [job.script, job.metadata, job.status]);

  const copy = async (label: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(label);
      setTimeout(() => setCopied(null), 1500);
    } catch {
      /* ignore */
    }
  };

  const toggleKeep = (sectionTitle: string) => {
    setKeep((prev) => {
      const next = new Set(prev);
      if (next.has(sectionTitle)) next.delete(sectionTitle);
      else next.add(sectionTitle);
      return next;
    });
  };

  const run = async (key: string, fn: () => Promise<ScriptJob>) => {
    setBusy(key);
    try {
      onUpdate(await fn());
    } catch {
      /* ignore — the card stays as-is */
    } finally {
      setBusy(null);
    }
  };

  const dump = async () => {
    try {
      await deleteScriptJob(job.id);
    } catch {
      /* ignore */
    }
    onDelete(job.id);
  };

  const meta = job.metadata;
  const ready = job.status === 'ready';

  return (
    <li className="rounded-card border border-border bg-surface p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-foreground">{job.topic}</p>
          <div className="mt-1 flex items-center gap-2">
            <Badge tone={STATUS_TONE[job.status] ?? 'neutral'}>{job.status}</Badge>
            <span className="text-xs text-muted">{job.progress}%</span>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {job.focus_points.length > 0 && (
            <div className="hidden flex-wrap justify-end gap-1 sm:flex">
              {job.focus_points.map((p) => (
                <Badge key={p} tone="info">
                  {p}
                </Badge>
              ))}
            </div>
          )}
          <Button variant="ghost" size="sm" onClick={() => void dump()}>
            <Trash2 aria-hidden className="h-3.5 w-3.5" />
            Dump
          </Button>
        </div>
      </div>

      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-surface-muted">
        <div
          className={`h-full transition-all ${job.status === 'failed' ? 'bg-danger' : 'bg-primary'}`}
          style={{ width: `${job.progress}%` }}
        />
      </div>

      {job.error && <p className="mt-2 text-xs text-danger">{job.error}</p>}

      {ready && (
        <div className="mt-4 space-y-4">
          <div>
            <label className="text-xs font-semibold uppercase tracking-wide text-muted">
              Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="mt-1 w-full rounded border border-border bg-surface px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none"
            />
          </div>

          <div>
            <label className="text-xs font-semibold uppercase tracking-wide text-muted">
              Description
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={4}
              className="mt-1 w-full rounded border border-border bg-surface px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none"
            />
          </div>

          <div>
            <label className="text-xs font-semibold uppercase tracking-wide text-muted">
              Script
            </label>
            <textarea
              value={script}
              onChange={(e) => setScript(e.target.value)}
              rows={16}
              className="mt-1 w-full rounded border border-border bg-surface px-3 py-2 font-mono text-sm leading-relaxed text-foreground focus:border-primary focus:outline-none"
            />
          </div>

          {job.outline.length > 0 && (
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                Keep sections (locked sections are preserved on revise)
              </p>
              <ul className="mt-1.5 space-y-1">
                {job.outline.map((s) => (
                  <li
                    key={s.title}
                    className="flex items-center justify-between rounded border border-border bg-surface-muted px-2.5 py-1.5"
                  >
                    <span className="text-sm text-foreground">{s.title}</span>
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
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="space-y-2 border-t border-border pt-3">
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={scope}
                onChange={(e) => setScope(e.target.value)}
                placeholder="Change scope (e.g. narrow to just the cost comparison)"
                className="min-w-0 flex-1 rounded border border-border bg-surface px-3 py-2 text-sm text-foreground placeholder:text-muted focus:border-primary focus:outline-none"
              />
              <Button
                variant="outline"
                size="sm"
                disabled={busy !== null}
                onClick={() => void run('revise', () => reviseScript(job.id, scope, [], [...keep]))}
              >
                {busy === 'revise' ? '…' : 'Revise'}
              </Button>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={enhance}
                onChange={(e) => setEnhance(e.target.value)}
                placeholder="Enhance (e.g. make the hook punchier)"
                className="min-w-0 flex-1 rounded border border-border bg-surface px-3 py-2 text-sm text-foreground placeholder:text-muted focus:border-primary focus:outline-none"
              />
              <Button
                variant="outline"
                size="sm"
                disabled={busy !== null}
                onClick={() => void run('enhance', () => enhanceScript(job.id, enhance))}
              >
                <Wand2 aria-hidden className="h-3.5 w-3.5" />
                {busy === 'enhance' ? '…' : 'Enhance'}
              </Button>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 border-t border-border pt-3">
            <Button
              variant="primary"
              size="sm"
              disabled={busy !== null}
              onClick={() =>
                void run('save', () => patchScriptJob(job.id, { script, title, description }))
              }
            >
              {busy === 'save' ? '…' : 'Save edits'}
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={busy !== null}
              onClick={() => void run('done', () => markScriptDone(job.id))}
            >
              <Check aria-hidden className="h-3.5 w-3.5" />
              Mark done
            </Button>
          </div>
        </div>
      )}

      {job.status === 'done' && meta && (
        <div className="mt-4 space-y-4">
          <Section title="Title">
            <ul className="space-y-1">
              {meta.titles.map((t) => (
                <li key={t} className="flex items-center justify-between gap-2">
                  <span className="text-sm text-foreground">{t}</span>
                  <CopyButton copied={copied === 'title'} onClick={() => void copy('title', t)} />
                </li>
              ))}
            </ul>
          </Section>

          <Section title="Description">
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground">
              {meta.description}
            </p>
            <div className="mt-2">
              <CopyButton
                copied={copied === 'description'}
                onClick={() => void copy('description', meta.description)}
              />
            </div>
          </Section>

          <Section title="Tags">
            <ul className="flex flex-wrap gap-2">
              {meta.tags.map((t) => (
                <Badge key={t} tone="neutral">
                  {t}
                </Badge>
              ))}
            </ul>
          </Section>

          {meta.chapters.length > 0 && (
            <Section title="Chapters">
              <ul className="space-y-1">
                {meta.chapters.map((c) => (
                  <li key={`${c.time}-${c.title}`} className="flex gap-3 text-sm">
                    <span className="shrink-0 font-mono text-muted">{c.time}</span>
                    <span className="text-foreground">{c.title}</span>
                  </li>
                ))}
              </ul>
            </Section>
          )}

          {job.script && (
            <Section title="Script">
              <pre className="whitespace-pre-wrap text-sm leading-relaxed text-foreground">
                {job.script}
              </pre>
              <div className="mt-2">
                <CopyButton
                  copied={copied === 'script'}
                  onClick={() => void copy('script', job.script ?? '')}
                />
              </div>
            </Section>
          )}

          {job.sources.length > 0 && (
            <Section title="Sources">
              <ul className="space-y-1">
                {job.sources.map((s) => (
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
            </Section>
          )}
        </div>
      )}
    </li>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-wide text-muted">{title}</p>
      <div className="mt-1.5">{children}</div>
    </div>
  );
}

function CopyButton({ copied, onClick }: { copied: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex shrink-0 items-center gap-1 rounded border border-border px-2 py-1 text-xs text-muted transition-colors hover:text-foreground"
    >
      <Copy aria-hidden className="h-3 w-3" />
      {copied ? 'Copied' : 'Copy'}
    </button>
  );
}
