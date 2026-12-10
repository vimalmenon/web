import { useEffect, useState } from 'react';
import { Brain, History, Lightbulb, Scale, Sparkles, Trash2 } from 'lucide-react';
import { Badge, Button, Card, EmptyNote, ErrorNote, PageHeader } from '../components/ui';
import {
  approveProposal,
  deleteGuideline,
  flagDecision,
  getOracleFocus,
  listDecisions,
  listGuidelines,
  listProposals,
  proposeImprovements,
  queryOracle,
  rejectProposal,
  upsertGuideline,
} from '../lib/oracle';
import type { Guideline, OracleDecision, OracleFocus, Proposal } from '../lib/oracle';

const inputClass =
  'w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-foreground placeholder:text-muted focus:border-primary focus:outline-none';

export default function OraclePage() {
  const [question, setQuestion] = useState('');
  const [decision, setDecision] = useState<OracleDecision | null>(null);
  const [focus, setFocus] = useState<OracleFocus | null>(null);
  const [guidelines, setGuidelines] = useState<Guideline[]>([]);
  const [decisions, setDecisions] = useState<OracleDecision[]>([]);
  const [proposals, setProposals] = useState<Proposal[]>([]);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState('');
  const [priority, setPriority] = useState('0');
  const [loadingQuestion, setLoadingQuestion] = useState(false);
  const [savingGuideline, setSavingGuideline] = useState(false);
  const [proposingImprovements, setProposingImprovements] = useState(false);
  const [processingProposal, setProcessingProposal] = useState<string | null>(null);
  const [suggestionNote, setSuggestionNote] = useState('');
  const [error, setError] = useState('');

  const refresh = async () => {
    const [nextGuidelines, nextDecisions] = await Promise.all([listGuidelines(), listDecisions()]);
    setGuidelines(nextGuidelines);
    setDecisions(nextDecisions);
  };

  useEffect(() => {
    void Promise.all([refresh(), getOracleFocus(), listProposals()])
      .then(([, nextFocus, nextProposals]) => {
        setFocus(nextFocus);
        setProposals(nextProposals);
      })
      .catch(() => setError('Could not load Oracle data.'));
  }, []);

  const ask = async () => {
    const value = question.trim();
    if (!value || loadingQuestion) return;

    setLoadingQuestion(true);
    setError('');
    try {
      setDecision(await queryOracle(value));
    } catch {
      setError('Could not query the Oracle.');
    } finally {
      setLoadingQuestion(false);
    }
  };

  const addGuideline = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!title.trim() || !content.trim() || savingGuideline) return;

    setSavingGuideline(true);
    setError('');
    try {
      await upsertGuideline({
        title: title.trim(),
        content: content.trim(),
        category: category.trim() || undefined,
        priority: Number(priority) || 0,
      });
      setTitle('');
      setContent('');
      setCategory('');
      setPriority('0');
      setGuidelines(await listGuidelines());
    } catch {
      setError('Could not save the guideline.');
    } finally {
      setSavingGuideline(false);
    }
  };

  const removeGuideline = async (id: string) => {
    setError('');
    try {
      await deleteGuideline(id);
      setGuidelines(await listGuidelines());
    } catch {
      setError('Could not delete the guideline.');
    }
  };

  const reviewDecision = async (id: string, correct: boolean) => {
    setError('');
    try {
      await flagDecision(id, correct);
      setDecisions(await listDecisions());
    } catch {
      setError('Could not update the decision review.');
    }
  };

  const suggestImprovements = async () => {
    if (proposingImprovements) return;

    setProposingImprovements(true);
    setSuggestionNote('');
    setError('');
    try {
      const suggested = await proposeImprovements();
      setProposals(await listProposals());
      setSuggestionNote(`${suggested.length} proposals suggested`);
    } catch {
      setError('Could not propose improvements.');
    } finally {
      setProposingImprovements(false);
    }
  };

  const reviewProposal = async (id: string, approve: boolean) => {
    if (processingProposal) return;

    setProcessingProposal(id);
    setError('');
    try {
      if (approve) {
        await approveProposal(id);
      } else {
        await rejectProposal(id);
      }
      setProposals(await listProposals());
    } catch {
      setError(`Could not ${approve ? 'approve' : 'reject'} the proposal.`);
    } finally {
      setProcessingProposal(null);
    }
  };

  const pendingProposals = proposals.filter((proposal) => proposal.status === 'pending');
  const processedProposals = proposals.filter((proposal) => proposal.status !== 'pending');

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        title="Business Oracle"
        description="Ask business questions, manage operating guidelines, and review Oracle decisions."
      />

      {error && <ErrorNote>{error}</ErrorNote>}

      <div className="mt-6 space-y-6">
        <Card as="section">
          <div className="flex items-center gap-2">
            <Brain aria-hidden className="h-5 w-5 text-primary" />
            <h3 className="text-lg font-semibold">Focus</h3>
          </div>

          {focus && (
            <>
              <p className="mt-4 whitespace-pre-wrap font-semibold">{focus.focus}</p>

              {focus.top_guidelines.length === 0 && focus.recent_decisions.length === 0 ? (
                <div className="mt-4">
                  <EmptyNote>No focus details yet.</EmptyNote>
                </div>
              ) : (
                <div className="mt-4 space-y-2 text-sm text-muted">
                  {focus.top_guidelines.map((guideline) => (
                    <p key={guideline.id}>
                      [{guideline.category}] {guideline.title}
                    </p>
                  ))}
                  {focus.recent_decisions.map((item) => (
                    <p key={item.id}>
                      Q: {item.question} — Decision: {item.decision}
                    </p>
                  ))}
                </div>
              )}
            </>
          )}
        </Card>

        <Card as="section">
          <div className="flex items-center gap-2">
            <Sparkles aria-hidden className="h-5 w-5 text-primary" />
            <h3 className="text-lg font-semibold">Ask the Oracle</h3>
          </div>

          <form
            className="mt-4 space-y-3"
            onSubmit={(event) => {
              event.preventDefault();
              void ask();
            }}
          >
            <textarea
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              placeholder="What business decision should the Oracle help with?"
              aria-label="Oracle question"
              rows={4}
              className={inputClass}
            />
            <Button type="submit" variant="primary" disabled={loadingQuestion || !question.trim()}>
              <Sparkles aria-hidden className="h-4 w-4" />
              {loadingQuestion ? 'Thinking…' : 'Ask Oracle'}
            </Button>
          </form>

          {decision && (
            <div className="mt-5 border-t border-border pt-5">
              {decision.clarifying_question ? (
                <p className="rounded-lg border border-accent/40 bg-accent/5 px-3 py-2 text-sm text-accent">
                  <span className="font-semibold">The Oracle needs clarification:</span>{' '}
                  {decision.clarifying_question}
                </p>
              ) : (
                <>
                  <p className="text-sm font-semibold">{decision.decision}</p>
                  <p className="mt-2 whitespace-pre-wrap text-sm text-muted">
                    {decision.rationale}
                  </p>
                </>
              )}
              {decision.guidelines_used.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {decision.guidelines_used.map((id) => (
                    <Badge key={id}>{id}</Badge>
                  ))}
                </div>
              )}
            </div>
          )}
        </Card>

        <Card as="section">
          <div className="flex items-center gap-2">
            <Scale aria-hidden className="h-5 w-5 text-primary" />
            <h3 className="text-lg font-semibold">Guidelines</h3>
          </div>

          <form className="mt-4 space-y-3" onSubmit={(event) => void addGuideline(event)}>
            <input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Title"
              aria-label="Guideline title"
              className={inputClass}
            />
            <textarea
              value={content}
              onChange={(event) => setContent(event.target.value)}
              placeholder="Guideline content"
              aria-label="Guideline content"
              rows={3}
              className={inputClass}
            />
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                value={category}
                onChange={(event) => setCategory(event.target.value)}
                placeholder="Category"
                aria-label="Guideline category"
                className={inputClass}
              />
              <input
                type="number"
                value={priority}
                onChange={(event) => setPriority(event.target.value)}
                placeholder="Priority"
                aria-label="Guideline priority"
                className={inputClass}
              />
            </div>
            <Button
              type="submit"
              variant="primary"
              disabled={savingGuideline || !title.trim() || !content.trim()}
            >
              {savingGuideline ? 'Saving…' : 'Add guideline'}
            </Button>
          </form>

          <div className="mt-5 space-y-3">
            {guidelines.length === 0 ? (
              <EmptyNote>No guidelines yet.</EmptyNote>
            ) : (
              guidelines.map((guideline) => (
                <div
                  key={guideline.id}
                  className="flex items-start justify-between gap-3 rounded-lg border border-border p-3"
                >
                  <div className="min-w-0">
                    <p className="font-medium">{guideline.title}</p>
                    <p className="mt-1 text-sm text-muted">
                      {guideline.category || 'Uncategorized'} · Priority {guideline.priority}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => void removeGuideline(guideline.id)}
                    aria-label={`Delete ${guideline.title}`}
                    className="shrink-0 text-danger"
                  >
                    <Trash2 aria-hidden className="h-4 w-4" />
                  </Button>
                </div>
              ))
            )}
          </div>
        </Card>

        <Card as="section">
          <div className="flex items-center gap-2">
            <History aria-hidden className="h-5 w-5 text-primary" />
            <h3 className="text-lg font-semibold">Decision history</h3>
          </div>

          <div className="mt-4 space-y-3">
            {decisions.length === 0 ? (
              <EmptyNote>No decisions yet.</EmptyNote>
            ) : (
              decisions.map((item) => (
                <div key={item.id} className="rounded-lg border border-border p-3">
                  <p className="text-sm text-muted">{item.question}</p>
                  <p className="mt-2 font-semibold">{item.decision}</p>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <Badge
                      tone={
                        item.correct === true
                          ? 'success'
                          : item.correct === false
                            ? 'danger'
                            : 'neutral'
                      }
                    >
                      {item.correct === true
                        ? 'correct'
                        : item.correct === false
                          ? 'incorrect'
                          : 'unreviewed'}
                    </Badge>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => void reviewDecision(item.id, true)}
                    >
                      Correct
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => void reviewDecision(item.id, false)}
                    >
                      Incorrect
                    </Button>
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>

        <Card as="section">
          <div className="flex items-center gap-2">
            <Lightbulb aria-hidden className="h-5 w-5 text-primary" />
            <h3 className="text-lg font-semibold">Self-improvement</h3>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Button
              variant="primary"
              onClick={() => void suggestImprovements()}
              disabled={proposingImprovements}
            >
              <Lightbulb aria-hidden className="h-4 w-4" />
              {proposingImprovements ? 'Proposing…' : 'Propose improvements'}
            </Button>
            {suggestionNote && <span className="text-sm text-muted">{suggestionNote}</span>}
          </div>

          <div className="mt-5 space-y-3">
            {proposals.length === 0 ? (
              <EmptyNote>No proposals yet.</EmptyNote>
            ) : (
              <>
                {pendingProposals.map((proposal) => (
                  <div key={proposal.id} className="rounded-lg border border-border p-3">
                    <p className="font-semibold">{proposal.title}</p>
                    <p className="mt-1 text-sm text-muted">{proposal.content}</p>
                    <p className="mt-2 text-xs text-muted">
                      {proposal.category || 'Uncategorized'} · Priority {proposal.priority}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={processingProposal !== null}
                        onClick={() => void reviewProposal(proposal.id, true)}
                      >
                        Approve
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={processingProposal !== null}
                        onClick={() => void reviewProposal(proposal.id, false)}
                      >
                        Reject
                      </Button>
                    </div>
                  </div>
                ))}

                {processedProposals.length > 0 && (
                  <div className="space-y-1 text-sm text-muted">
                    {processedProposals.map((proposal) => (
                      <p key={proposal.id}>
                        {proposal.title} · {proposal.status}
                      </p>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
