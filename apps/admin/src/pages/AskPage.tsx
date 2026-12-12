import { useEffect, useState } from 'react';
import { MessageCircle, Send, Sparkles } from 'lucide-react';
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
import { Textarea, Tabs } from '../components/ui';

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

  const loadThreads = async (search?: string) => {
    try {
      setThreads(await getThreads(search?.trim() || undefined));
    } catch {
      // leave the list as-is on failure
    }
  };

  const loadAudit = async () => {
    try {
      setAudit(await getActionLog());
    } catch {
      // leave as-is on failure
    }
  };

  const loadConversations = async () => {
    try {
      setConversations(await getConversations());
    } catch {
      // leave as-is on failure
    }
  };

  useEffect(() => {
    void loadThreads();
    void loadAudit();
    void loadConversations();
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

      <form
        className="mt-6 flex items-center gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <Textarea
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

      {history.length > 0 && (
        <div className="mt-6">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-muted">
              Conversation
            </h3>
            <button
              type="button"
              onClick={() => {
                setConversationId(undefined);
                setHistory([]);
                setQuestion('');
                setAnswer('');
                setSources([]);
                setActions([]);
                setActionResult('');
              }}
              className="text-xs font-medium text-primary hover:underline"
            >
              Start new conversation
            </button>
          </div>
          <ul className="mt-3 divide-y divide-border rounded-card border border-border bg-surface">
            {history.map((turn, i) => (
              <li key={i} className="px-4 py-3">
                <p className="text-sm font-medium text-foreground">{turn.question}</p>
                <p className="mt-1 whitespace-pre-wrap break-words text-sm text-muted">
                  {turn.answer}
                </p>
              </li>
            ))}
          </ul>
        </div>
      )}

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
