import { useState } from 'react';
import { EmptyNote, ErrorNote, Input, Skeleton } from '../components/ui';
import { askSophiaLogs, queryLogs } from '../lib/helios';
import type { LogEntry } from '../lib/helios';

const LOG_SERVICES = [
  'angelos',
  'athena',
  'atlas',
  'clio',
  'helios',
  'hermes',
  'hestia',
  'iris',
  'orpheus',
  'pythia',
  'sophia',
] as const;

const TIME_RANGES = [
  { label: '15 minutes', minutes: 15 },
  { label: '1 hour', minutes: 60 },
  { label: '6 hours', minutes: 360 },
  { label: '24 hours', minutes: 1440 },
];

function capitalize(name: string): string {
  return name.charAt(0).toUpperCase() + name.slice(1);
}

export default function LogExplorerPage() {
  const [service, setService] = useState('');
  const [text, setText] = useState('');
  const [since, setSince] = useState(60);
  const [entries, setEntries] = useState<LogEntry[] | null>(null);
  const [query, setQuery] = useState('');
  const [queriedAt, setQueriedAt] = useState<Date | null>(null);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [aiAnswer, setAiAnswer] = useState<string | null>(null);
  const [aiError, setAiError] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);

  const runSearch = async (sinceMinutes: number = since) => {
    setHasSearched(true);
    setSearching(true);
    setError(false);
    setAiAnswer(null);
    try {
      const result = await queryLogs({
        service: service || undefined,
        text: text || undefined,
        since_minutes: sinceMinutes,
      });
      setEntries(result.entries);
      setQuery(result.query);
      setQueriedAt(new Date());
    } catch {
      setError(true);
      setEntries(null);
    } finally {
      setSearching(false);
    }
  };

  const askSophia = async () => {
    if (!text) return;
    setAiLoading(true);
    setAiAnswer(null);
    setAiError(false);
    try {
      const res = await askSophiaLogs(text);
      setAiAnswer(res.answer);
      setAiError(false);
    } catch {
      setAiError(true);
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div>
      <h2 className="text-2xl font-bold tracking-tight">Log Explorer</h2>
      <p className="mt-1 max-w-3xl text-sm text-muted">
        Search and filter cluster logs directly, without leaving for Grafana.
      </p>

      <div className="mt-4 flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1 text-xs text-muted">
          Service
          <select
            value={service}
            onChange={(e) => setService(e.target.value)}
            className="h-11 rounded border border-border bg-surface px-3 py-2 text-sm text-foreground"
          >
            <option value="">All services</option>
            {LOG_SERVICES.map((s) => (
              <option key={s} value={s}>
                {capitalize(s)}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1 text-xs text-muted">
          Search
          <Input
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') void runSearch();
            }}
            placeholder="error, timeout, checkout…"
            className="h-11 w-64"
          />
        </label>

        <label className="flex flex-col gap-1 text-xs text-muted">
          Time range
          <select
            value={since}
            onChange={(e) => setSince(Number(e.target.value))}
            className="h-11 rounded border border-border bg-surface px-3 py-2 text-sm text-foreground"
          >
            {TIME_RANGES.map((t) => (
              <option key={t.minutes} value={t.minutes}>
                {t.label}
              </option>
            ))}
          </select>
        </label>

        <button
          type="button"
          onClick={() => void runSearch()}
          disabled={searching}
          className="inline-flex h-11 items-center justify-center rounded bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:opacity-50"
        >
          {searching ? 'Searching…' : 'Search'}
        </button>

        <button
          type="button"
          onClick={() => void runSearch(15)}
          disabled={searching}
          className="inline-flex h-11 items-center justify-center rounded border border-border bg-surface px-4 py-2 text-sm font-medium text-foreground hover:bg-surface-muted disabled:opacity-50"
        >
          Tail latest
        </button>

        <button
          type="button"
          onClick={() => void askSophia()}
          disabled={!text || aiLoading}
          className="inline-flex h-11 items-center justify-center rounded border border-border bg-surface px-4 py-2 text-sm font-medium text-foreground hover:bg-surface-muted disabled:opacity-50"
        >
          {aiLoading ? 'Asking…' : 'Ask Sophia'}
        </button>
      </div>

      {searching ? (
        <div className="mt-4">
          <Skeleton rows={3} />
        </div>
      ) : error ? (
        <div className="mt-4">
          <ErrorNote onRetry={() => void runSearch()}>Could not query logs.</ErrorNote>
        </div>
      ) : !hasSearched ? (
        <div className="mt-4">
          <EmptyNote>Run a search or tail the latest logs to see results.</EmptyNote>
        </div>
      ) : null}

      {aiError ? (
        <div className="mt-4">
          <ErrorNote onRetry={() => void askSophia()}>
            Sophia could not answer that right now.
          </ErrorNote>
        </div>
      ) : aiAnswer !== null ? (
        <div className="mt-4 rounded-card border border-border bg-surface p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">
            Sophia&apos;s read
          </p>
          <p className="mt-1 text-sm leading-relaxed">{aiAnswer}</p>
        </div>
      ) : null}

      {entries !== null && (
        <div className="mt-4">
          <p className="text-xs text-muted">
            {entries.length} line{entries.length === 1 ? '' : 's'}
            {queriedAt && <> · queried at {queriedAt.toLocaleTimeString()}</>}
            {query && (
              <code className="ml-2 break-all rounded bg-surface-muted px-1.5 py-0.5 font-mono">
                {query}
              </code>
            )}
          </p>
          {entries.length === 0 ? (
            <div className="mt-2">
              <EmptyNote>No matching log lines.</EmptyNote>
            </div>
          ) : (
            <ul className="mt-2 divide-y divide-border rounded-card border border-border bg-surface font-mono text-xs">
              {entries.map((entry, i) => (
                <li key={i} className="flex gap-3 px-3 py-1.5">
                  <span className="shrink-0 text-muted">
                    {new Date(entry.ts / 1000000).toLocaleTimeString()}
                  </span>
                  {entry.app && (
                    <span className="shrink-0 rounded border border-border px-1 text-[10px] text-muted">
                      {entry.app}
                    </span>
                  )}
                  <span className="min-w-0 break-all text-foreground">{entry.line}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

// TODO(a11y-contrast, COM-2141): WCAG AA contrast / colour-only audit of
// LogExplorerPage.tsx (audit 2026-12-18). Contrast failures:
// - `text-muted` #64748b on `bg-background` #f3f7fa = 4.42:1 (< 4.5:1) for
//   page description and filter labels outside white surfaces.
// - `<code>` inside the `text-muted` paragraph with `bg-surface-muted` #e2e8f0
//   inherits text-muted -> 3.86:1 (< 4.5:1).
// - `border-border` #e2e8f0 on `bg-surface` #ffffff = 1.23:1 (< 3:1 UI
//   boundary) for inputs, buttons, result list and line-number chips.
// Passing: text-primary-foreground on bg-primary 5.03:1, text-foreground
// 17.85:1, text-muted on bg-surface 4.76:1.
// Colour-only signalling: none found — loading/error/result states use text
// and ErrorNote role="alert"; no colour-only status indicator.
