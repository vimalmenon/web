import { useCallback, useEffect, useState } from 'react';
import { ClipboardList, MessageCircle, PenTool, RefreshCw, Send, Sparkles } from 'lucide-react';
import { answerQuestion, createQuestion, listQuestions } from '../lib/helios';
import type { QAQuestion, QARole } from '../lib/helios';
import {
  Badge,
  Button,
  Card,
  EmptyNote,
  ErrorNote,
  PageHeader,
  Select,
  Skeleton,
} from '../components/ui';

const ROLE_OPTIONS = [
  { value: 'product-owner', label: 'Product Owner' },
  { value: 'oracle', label: 'Oracle' },
  { value: 'ux-designer', label: 'UX Designer' },
];

const ROLE_META: Record<
  QARole,
  { label: string; tone: 'info' | 'warning' | 'success'; icon: typeof ClipboardList }
> = {
  'product-owner': { label: 'Product Owner', tone: 'info', icon: ClipboardList },
  oracle: { label: 'Oracle', tone: 'warning', icon: Sparkles },
  'ux-designer': { label: 'UX Designer', tone: 'success', icon: PenTool },
};

export default function QAPage() {
  const [questions, setQuestions] = useState<QAQuestion[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [role, setRole] = useState<QARole>('product-owner');
  const [draft, setDraft] = useState('');
  const [posting, setPosting] = useState(false);
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  const refreshQuestions = useCallback(async () => {
    setLoading(true);
    setError(false);

    try {
      setQuestions(await listQuestions());
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshQuestions();
  }, [refreshQuestions]);

  const onSubmit = async () => {
    if (!draft.trim()) return;

    setPosting(true);
    setError(false);

    try {
      const question = await createQuestion(role, draft);
      setQuestions((current) => [question, ...(current ?? [])]);
      setDraft('');
    } catch {
      setError(true);
    } finally {
      setPosting(false);
    }
  };

  const onAnswer = async (id: string) => {
    const answer = replyDrafts[id] ?? '';
    if (!answer.trim()) return;

    setReplyingTo(id);
    setError(false);

    try {
      const updated = await answerQuestion(id, answer);
      setQuestions(
        (current) => current?.map((question) => (question.id === id ? updated : question)) ?? null
      );
      setReplyDrafts((current) => {
        const next = { ...current };
        delete next[id];
        return next;
      });
    } catch {
      setError(true);
    } finally {
      setReplyingTo(null);
    }
  };

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        title="Q&A"
        description="Ask the Product Owner, Oracle, or UX Designer a question and track the answer."
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={() => void refreshQuestions()}
            disabled={loading}
          >
            <RefreshCw aria-hidden className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            {loading ? 'Refreshing…' : 'Refresh'}
          </Button>
        }
      />

      {error && <ErrorNote>Could not reach the Q&A backend.</ErrorNote>}

      <Card as="section" className="mt-6">
        <h3 className="flex items-center gap-2 text-lg font-semibold text-foreground">
          <MessageCircle aria-hidden className="h-5 w-5 text-primary" />
          Ask a question
        </h3>

        <div className="mt-4 space-y-3">
          <label className="block">
            <span className="mb-1 block text-xs text-muted">Role</span>
            <Select
              value={role}
              onChange={(value) => setRole(value as QARole)}
              options={ROLE_OPTIONS}
              aria-label="Role"
              className="w-full sm:w-auto"
            />
          </label>

          <textarea
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder="e.g. Should we prioritize the metrics dashboard next?"
            aria-label="Question"
            rows={3}
            className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-foreground placeholder:text-muted focus:border-primary focus:outline-none"
          />

          <Button
            variant="primary"
            onClick={() => void onSubmit()}
            disabled={posting || !draft.trim()}
          >
            <Send aria-hidden className="h-4 w-4" />
            {posting ? 'Asking…' : 'Ask'}
          </Button>
        </div>
      </Card>

      {loading && !questions ? (
        <Card className="mt-6">
          <Skeleton rows={5} />
        </Card>
      ) : !questions ? (
        <div className="mt-6">
          <EmptyNote>
            No questions yet — ask the Product Owner, Oracle, or UX Designer a question above.
          </EmptyNote>
        </div>
      ) : (
        <div className="mt-6 space-y-2">
          {questions.map((question) => (
            <QuestionCard
              key={question.id}
              question={question}
              replyDraft={replyDrafts[question.id] ?? ''}
              replyingTo={replyingTo}
              onReplyDraftChange={(value) =>
                setReplyDrafts((current) => ({ ...current, [question.id]: value }))
              }
              onAnswer={() => void onAnswer(question.id)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function QuestionCard({
  question,
  replyDraft,
  replyingTo,
  onReplyDraftChange,
  onAnswer,
}: {
  question: QAQuestion;
  replyDraft: string;
  replyingTo: string | null;
  onReplyDraftChange: (value: string) => void;
  onAnswer: () => void;
}) {
  const role = ROLE_META[question.role as QARole] ?? ROLE_META.oracle;

  return (
    <article className="rounded border border-border bg-surface p-3">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
        <div className="min-w-0 flex-1">
          <p className="break-words text-sm font-medium text-foreground">{question.question}</p>
          <p className="mt-1 text-[11px] text-muted">
            {question.author} · {new Date(question.created_at).toLocaleString()}
          </p>

          {question.status === 'answered' && (
            <div className="mt-3 border-t border-border pt-3">
              <p className="text-xs font-semibold text-primary">Answer</p>
              <p className="mt-1 whitespace-pre-wrap break-words text-sm text-foreground">
                {question.answer}
              </p>
              {question.answered_at && (
                <p className="mt-1 text-[11px] text-muted">
                  Answered {new Date(question.answered_at).toLocaleString()}
                </p>
              )}
            </div>
          )}
        </div>

        <div className="flex flex-wrap gap-1 sm:shrink-0">
          <Badge tone={role.tone}>
            <role.icon aria-hidden className="mr-1 h-3 w-3" />
            {role.label}
          </Badge>
          {question.status === 'answered' ? (
            <Badge tone="success">Answered</Badge>
          ) : (
            <Badge tone="warning">Open</Badge>
          )}
        </div>
      </div>

      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
        <textarea
          value={replyDraft}
          onChange={(event) => onReplyDraftChange(event.target.value)}
          placeholder="Write a reply…"
          aria-label={`Reply to ${question.question}`}
          rows={2}
          className="min-w-0 flex-1 rounded-lg border border-border bg-surface px-3 py-2 text-sm text-foreground placeholder:text-muted focus:border-primary focus:outline-none"
        />
        <Button
          variant="outline"
          size="sm"
          onClick={onAnswer}
          disabled={replyingTo !== null || !replyDraft.trim()}
          className="w-full sm:w-auto"
        >
          <MessageCircle aria-hidden className="h-4 w-4" />
          {replyingTo === question.id ? 'Replying…' : 'Reply'}
        </Button>
      </div>
    </article>
  );
}
