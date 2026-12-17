import { useEffect, useState } from 'react';
import { MessageCircle, Sparkles } from 'lucide-react';
import ChatMessageInput from '../components/ChatMessageInput';
import ConversationDisplay from '../components/ConversationDisplay';
import {
  askSophia,
  askSophiaLogs,
  getActionLog,
  getConversation,
  getConversations,
  getThreads,
  runAction,
} from '../lib/helios';
import type { ActionLogEntry, ConversationSummary, SophiaAction, Thread } from '../lib/helios';
import { ErrorNote, Input, Tabs } from '../components/ui';

interface Source {
  id: string;
  title: string;
}

export default function AskPage() {
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [sources, setSources] = useState<Source[]>([]);
  const [actions, setActions] = useState<SophiaAction[]>([]);
  const [confirmAction, setConfirmAction] = useState<SophiaAction | null>(null);
  const [actionResult, setActionResult] = useState('');
  const [runningAction, setRunningAction] = useState(false);
  const [audit, setAudit] = useState<ActionLogEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [mode, setMode] = useState<'architecture' | 'logs'>('architecture');
  const [threads, setThreads] = useState<Thread[]>([]);
  const [historySearch, setHistorySearch] = useState('');
  const [history, setHistory] = useState<{ question: string; answer: string }[]>([]);
  const [conversationId, setConversationId] = useState<string | undefined>(undefined);
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);

  const loadThreads = async (search?: string): Promise<boolean> => {
    try {
      setThreads(await getThreads(search?.trim() || undefined));
      return true;
    } catch {
      // leave the list as-is on failure
      return false;
    }
  };

  const loadAudit = async (): Promise<boolean> => {
    try {
      setAudit(await getActionLog());
      return true;
    } catch {
      // leave as-is on failure
      return false;
    }
  };

  const loadConversations = async (): Promise<boolean> => {
    try {
      setConversations(await getConversations());
      return true;
    } catch {
      // leave as-is on failure
      return false;
    }
  };

  const [initialLoadError, setInitialLoadError] = useState(false);

  const reloadInitialData = async () => {
    const results = await Promise.all([loadThreads(), loadAudit(), loadConversations()]);
    setInitialLoadError(results.some((success) => !success));
  };

  useEffect(() => {
    void reloadInitialData();
  }, []);

  const viewThread = (t: Thread) => {
    setQuestion(t.question);
    setAnswer(t.answer);
    setSources(t.sources ?? []);
    setActions([]);
    setActionResult('');
  };

  const viewConversation = async (conversationIdToLoad: string) => {
    try {
      const turns = await getConversation(conversationIdToLoad);
      setConversationId(conversationIdToLoad);
      setHistory(turns.map((t) => ({ question: t.question, answer: t.answer })));
      setAnswer('');
      setSources([]);
      setActions([]);
      setActionResult('');
    } catch {
      // ignore load failure
    }
  };

  const submit = async () => {
    const q = question.trim();
    if (!q || loading) return;

    setLoading(true);
    setError(false);
    setAnswer('');
    setSources([]);
    setActions([]);
    setActionResult('');
    setConfirmAction(null);

    try {
      let result: {
        answer: string;
        sources: Source[];
        actions: SophiaAction[];
        conversation_id?: string;
      };
      if (mode === 'logs') {
        result = await askSophiaLogs(q);
      } else {
        result = await askSophia(q, history, conversationId);
      }
      setAnswer(result.answer);
      setSources(result.sources ?? []);
      setActions(result.actions ?? []);
      if (mode === 'architecture') {
        setHistory((prev) => [...prev, { question: q, answer: result.answer }]);
        if (result.conversation_id) setConversationId(result.conversation_id);
        void loadConversations();
      }
      void loadThreads();
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  };

  const runPendingAction = async () => {
    if (!confirmAction) return;
    setRunningAction(true);
    try {
      const result = await runAction(confirmAction.type, confirmAction.target);
      setActionResult(result.message);
      setAudit(await getActionLog());
    } catch {
      setActionResult('Action failed.');
    } finally {
      setRunningAction(false);
      setConfirmAction(null);
    }
  };

  return (
    <div className="mx-auto w-full">
      <h2 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
        <Sparkles aria-hidden className="h-6 w-6 text-primary" />
        Ask Sophia
      </h2>
      <p className="mt-1 text-sm text-muted">
        {mode === 'architecture'
          ? 'Ask about the Complete Automate architecture and get a grounded, cited answer.'
          : 'Ask about cluster logs and errors — grounded in Loki.'}
      </p>

      {initialLoadError && (
        <div className="mt-4">
          <ErrorNote onRetry={() => void reloadInitialData()}>
            Could not load Sophia history.
          </ErrorNote>
        </div>
      )}

      <Tabs
        aria-label="Ask Sophia data source"
        options={[
          { value: 'architecture', label: 'Architecture' },
          { value: 'logs', label: 'Logs' },
        ]}
        value={mode}
        onValueChange={setMode}
        grow
        className="mt-4"
      />

      <ChatMessageInput
        value={question}
        onChange={setQuestion}
        onSubmit={() => void submit()}
        placeholder={
          mode === 'architecture'
            ? 'How do the services talk to each other?'
            : 'Are there any errors in pythia?'
        }
        loading={loading}
      />

      <ConversationDisplay
        turns={history}
        onReset={() => {
          setConversationId(undefined);
          setHistory([]);
          setQuestion('');
          setAnswer('');
          setSources([]);
          setActions([]);
          setActionResult('');
        }}
      />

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
            <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-foreground">
              {answer}
            </p>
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

          {actions.length > 0 && (
            <div className="mt-4 border-t border-border pt-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                Suggested actions
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {actions.map((action, i) => (
                  <button
                    key={`${action.type}-${action.target}-${i}`}
                    type="button"
                    onClick={() => setConfirmAction(action)}
                    className="rounded border border-border bg-surface-muted px-3 py-1.5 text-xs font-medium text-foreground hover:bg-surface"
                  >
                    {action.type === 'restart_deployment' ? 'Restart' : 'Delete'} {action.target}
                  </button>
                ))}
              </div>
            </div>
          )}

          {confirmAction && (
            <div className="mt-4 rounded border border-danger/30 bg-danger/5 p-3">
              <p className="text-sm text-foreground">
                Confirm{' '}
                {confirmAction.type === 'restart_deployment'
                  ? 'restart of deployment'
                  : 'deletion of pod'}{' '}
                <span className="font-semibold">{confirmAction.target}</span>?
              </p>
              <div className="mt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => void runPendingAction()}
                  disabled={runningAction}
                  className="rounded bg-danger px-3 py-1.5 text-xs font-semibold text-white hover:bg-danger/90 disabled:opacity-50"
                >
                  {runningAction ? 'Running…' : 'Confirm'}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmAction(null)}
                  className="rounded border border-border bg-surface px-3 py-1.5 text-xs font-medium text-foreground hover:bg-surface-muted"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {actionResult && !confirmAction && (
            <p className="mt-3 text-xs text-muted">{actionResult}</p>
          )}
        </div>
      )}

      {conversations.length > 0 && (
        <div className="mt-8 border-t border-border pt-6">
          <h3 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-muted">
            <MessageCircle aria-hidden className="h-4 w-4" />
            Conversations
          </h3>
          <ul className="mt-3 divide-y divide-border rounded-card border border-border bg-surface">
            {conversations.map((conv) => (
              <li key={conv.conversation_id}>
                <button
                  type="button"
                  onClick={() => void viewConversation(conv.conversation_id)}
                  className={`w-full px-4 py-3 text-left hover:bg-surface-muted ${
                    conv.conversation_id === conversationId ? 'bg-surface-muted' : ''
                  }`}
                >
                  <p className="text-sm font-medium text-foreground">{conv.title}</p>
                  <p className="mt-0.5 text-xs text-muted">
                    {conv.turn_count} turn{conv.turn_count === 1 ? '' : 's'} ·{' '}
                    {new Date(conv.updated_at).toLocaleString()}
                  </p>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-8 border-t border-border pt-6">
        <h3 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-muted">
          <MessageCircle aria-hidden className="h-4 w-4" />
          History
        </h3>
        <div className="mt-3 flex gap-2">
          <Input
            value={historySearch}
            onChange={(e) => setHistorySearch(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') void loadThreads(historySearch);
            }}
            placeholder="Search past questions…"
            className="min-w-0 flex-1"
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

      <div className="mt-8 border-t border-border pt-6">
        <h3 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-muted">
          Action history
        </h3>
        {audit.length === 0 ? (
          <p className="mt-3 text-sm text-muted">No actions run yet.</p>
        ) : (
          <ul className="mt-3 divide-y divide-border rounded-card border border-border bg-surface">
            {audit.map((entry) => (
              <li key={entry.id} className="px-4 py-3">
                <p className="text-sm text-foreground">
                  <span className="font-medium">
                    {entry.action_type.replace('_', ' ')} {entry.target}
                  </span>{' '}
                  <span className={entry.success ? 'text-foreground' : 'text-danger'}>
                    {entry.success ? '✓ succeeded' : '✗ failed'}
                  </span>
                </p>
                <p className="mt-0.5 text-xs text-muted">
                  {new Date(entry.created_at).toLocaleString()} — {entry.message}
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

// TODO(a11y-contrast, COM-2141): WCAG AA contrast / colour-only audit of
// AskPage.tsx (audit 2026-12-18). Contrast failures:
// - `text-muted` #64748b on `bg-background` #f3f7fa = 4.42:1 (< 4.5:1) for the
//   page description, loading hints and section labels outside white Cards.
// - Source pill `bg-surface-muted` #e2e8f0 with inherited `text-muted` #64748b
//   = 3.86:1 (< 4.5:1) for the 11px source id text.
// - `border-border` #e2e8f0 on `bg-surface` #ffffff = 1.23:1 and
//   `border-danger/30` on `bg-danger/5` (~1.7:1) are below the 3:1 UI boundary
//   threshold.
// Passing: text-white on bg-danger 6.47:1, text-danger #b91c1c on bg-danger/5
// 5.97:1, text-foreground 17.85:1, text-muted on bg-surface 4.76:1.
// Colour-only signalling: none found — error/success states include text and
// role="alert"; no status dot or icon-only colour indicator.
