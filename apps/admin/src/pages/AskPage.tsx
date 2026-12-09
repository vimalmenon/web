import { useEffect, useState } from 'react';
import { MessageCircle, Send, Sparkles } from 'lucide-react';
import { askSophia, askSophiaLogs, getThreads } from '../lib/helios';
import type { Thread } from '../lib/helios';
import { ClearableInput } from '../components/ui';

interface Source {
  id: string;
  title: string;
}

export default function AskPage() {
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [sources, setSources] = useState<Source[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [mode, setMode] = useState<'architecture' | 'logs'>('architecture');
  const [threads, setThreads] = useState<Thread[]>([]);
  const [historySearch, setHistorySearch] = useState('');

  const loadThreads = async (search?: string) => {
    try {
      setThreads(await getThreads(search?.trim() || undefined));
    } catch {
      // leave the list as-is on failure
    }
  };

  useEffect(() => {
    void loadThreads();
  }, []);

  const viewThread = (t: Thread) => {
    setQuestion(t.question);
    setAnswer(t.answer);
    setSources(t.sources ?? []);
  };

  const submit = async () => {
    const q = question.trim();
    if (!q || loading) return;

    setLoading(true);
    setError(false);
    setAnswer('');
    setSources([]);

    try {
      const result = mode === 'logs' ? await askSophiaLogs(q) : await askSophia(q);
      setAnswer(result.answer);
      setSources(result.sources ?? []);
      void loadThreads();
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl">
      <h2 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
        <Sparkles aria-hidden className="h-6 w-6 text-primary" />
        Ask Sophia
      </h2>
      <p className="mt-1 text-sm text-muted">
        {mode === 'architecture'
          ? 'Ask about the Complete Automate architecture and get a grounded, cited answer.'
          : 'Ask about cluster logs and errors — grounded in Loki.'}
      </p>

      <div className="mt-4 flex gap-1 rounded-card border border-border bg-surface p-1">
        <button
          type="button"
          onClick={() => setMode('architecture')}
          className={`flex-1 rounded px-3 py-1.5 text-sm font-medium transition-colors ${
            mode === 'architecture'
              ? 'bg-primary text-primary-foreground'
              : 'text-muted hover:text-foreground'
          }`}
        >
          Architecture
        </button>
        <button
          type="button"
          onClick={() => setMode('logs')}
          className={`flex-1 rounded px-3 py-1.5 text-sm font-medium transition-colors ${
            mode === 'logs'
              ? 'bg-primary text-primary-foreground'
              : 'text-muted hover:text-foreground'
          }`}
        >
          Logs
        </button>
      </div>

      <form
        className="mt-6 flex items-center gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <ClearableInput
          value={question}
          onChange={setQuestion}
          placeholder={
            mode === 'architecture'
              ? 'How do the services talk to each other?'
              : 'Are there any errors in pythia?'
          }
          aria-label="Ask a question"
          className="px-4 py-2.5"
        />
        <button
          type="submit"
          disabled={loading || !question.trim()}
          className="flex shrink-0 items-center gap-2 rounded-card bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Send aria-hidden className="h-4 w-4" />
          Ask
        </button>
      </form>

      {loading && (
        <p className="mt-6 flex items-center gap-2 text-sm text-muted">
          <MessageCircle aria-hidden className="h-4 w-4 animate-pulse" />
          Thinking…
        </p>
      )}

      {error && !loading && (
        <p
          role="alert"
          className="mt-6 rounded-card border border-danger/30 bg-danger/5 p-4 text-sm text-danger"
        >
          Could not get an answer.
        </p>
      )}

      {!loading && !error && answer && (
        <div className="mt-6 rounded-card border border-border bg-surface p-5">
          <div className="flex items-start gap-3">
            <MessageCircle aria-hidden className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground">{answer}</p>
          </div>

          {sources.length > 0 && (
            <div className="mt-4 border-t border-border pt-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted">Sources</p>
              <ul className="mt-2 flex flex-wrap gap-2">
                {sources.map((source) => (
                  <li
                    key={source.id}
                    className="rounded border border-border bg-surface-muted px-2.5 py-1.5"
                  >
                    <p className="text-xs font-medium text-foreground">{source.title}</p>
                    <p className="mt-0.5 text-[11px] text-muted">{source.id}</p>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      <div className="mt-8 border-t border-border pt-6">
        <h3 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-muted">
          <MessageCircle aria-hidden className="h-4 w-4" />
          History
        </h3>
        <div className="mt-3 flex gap-2">
          <input
            value={historySearch}
            onChange={(e) => setHistorySearch(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') void loadThreads(historySearch);
            }}
            placeholder="Search past questions…"
            className="flex-1 rounded border border-border bg-surface px-3 py-2 text-sm text-foreground"
          />
          <button
            type="button"
            onClick={() => void loadThreads(historySearch)}
            className="rounded border border-border bg-surface px-3 py-2 text-sm text-foreground hover:bg-surface-muted"
          >
            Search
          </button>
        </div>
        {threads.length === 0 ? (
          <p className="mt-3 text-sm text-muted">No saved conversations yet.</p>
        ) : (
          <ul className="mt-3 divide-y divide-border rounded-card border border-border bg-surface">
            {threads.map((t) => (
              <li key={t.id}>
                <button
                  type="button"
                  onClick={() => viewThread(t)}
                  className="w-full px-4 py-3 text-left hover:bg-surface-muted"
                >
                  <p className="text-sm font-medium text-foreground">{t.question}</p>
                  <p className="mt-0.5 text-xs text-muted">
                    {new Date(t.created_at).toLocaleString()}
                  </p>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
