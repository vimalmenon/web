import { useState } from 'react';
import { Lightbulb, Sparkles, TrendingUp, Wand2 } from 'lucide-react';
import {
  createStory,
  createStoryFromInput,
  decide,
  decideNextStory,
  suggestImprovements,
  suggestNext,
  suggestStory,
} from '../lib/helios';
import type { CreatedStory, ImprovementItem, NextSuggestion, StoryDraft } from '../lib/helios';
import {
  Badge,
  Button,
  Card,
  ClearableInput,
  ErrorNote,
  PageHeader,
  Skeleton,
} from '../components/ui';
import { PRIORITY_TONE, priorityLabel } from '../lib/po';

export default function CreateStoryPage() {
  const [recommendation, setRecommendation] = useState('');
  const [picks, setPicks] = useState<NextSuggestion[]>([]);
  const [improvements, setImprovements] = useState<ImprovementItem[]>([]);
  const [decisions, setDecisions] = useState<
    Record<string, { decision: string; identifier: string | null }>
  >({});
  const [deciding, setDeciding] = useState<string | null>(null);
  const [nextDecisions, setNextDecisions] = useState<
    Record<string, { decision: string; identifier: string | null }>
  >({});
  const [nextDeciding, setNextDeciding] = useState<string | null>(null);
  const [loadingNext, setLoadingNext] = useState(false);
  const [loadingImprovements, setLoadingImprovements] = useState(false);
  const [ideaInput, setIdeaInput] = useState('');
  const [creating, setCreating] = useState(false);
  const [createdStory, setCreatedStory] = useState<CreatedStory | null>(null);
  const [suggestedStory, setSuggestedStory] = useState<StoryDraft | null>(null);
  const [loadingStory, setLoadingStory] = useState(false);
  const [addingStory, setAddingStory] = useState(false);
  const [addedStory, setAddedStory] = useState<{ identifier: string; title: string } | null>(null);
  const [error, setError] = useState(false);

  const onSuggestNext = async () => {
    setLoadingNext(true);
    setError(false);
    try {
      const result = await suggestNext();
      setRecommendation(result.recommendation);
      setPicks(result.backlog ?? []);
    } catch {
      setError(true);
    } finally {
      setLoadingNext(false);
    }
  };

  const onSuggestImprovements = async () => {
    setLoadingImprovements(true);
    setError(false);
    try {
      setImprovements((await suggestImprovements()).improvements);
    } catch {
      setError(true);
    } finally {
      setLoadingImprovements(false);
    }
  };

  const onSuggestStory = async () => {
    setLoadingStory(true);
    setError(false);
    setSuggestedStory(null);
    setAddedStory(null);
    try {
      setSuggestedStory(await suggestStory());
    } catch {
      setError(true);
    } finally {
      setLoadingStory(false);
    }
  };

  const onAddStory = async () => {
    if (!suggestedStory || !suggestedStory.title) return;
    setAddingStory(true);
    setError(false);
    try {
      const created = await createStory(
        suggestedStory.title,
        suggestedStory.description,
        suggestedStory.priority ?? undefined
      );
      setAddedStory({ identifier: created.identifier, title: suggestedStory.title });
      setSuggestedStory(null);
    } catch {
      setError(true);
    } finally {
      setAddingStory(false);
    }
  };

  const onDecide = async (item: ImprovementItem, decision: 'approved' | 'denied' | 'postponed') => {
    setDeciding(item.title);
    setError(false);
    try {
      const result = await decide(
        item.title,
        decision,
        item.description,
        item.priority ?? undefined
      );
      setDecisions((previous) => ({ ...previous, [item.title]: result }));
    } catch {
      setError(true);
    } finally {
      setDeciding(null);
    }
  };

  const onNextDecide = async (item: NextSuggestion, decision: 'pick' | 'later') => {
    setNextDeciding(item.identifier);
    setError(false);
    try {
      const result = await decideNextStory(item.identifier, item.title, decision);
      setNextDecisions((previous) => ({ ...previous, [item.identifier]: result }));
    } catch {
      setError(true);
    } finally {
      setNextDeciding(null);
    }
  };

  const onCreateFromInput = async () => {
    const text = ideaInput.trim();
    if (!text) return;
    setCreating(true);
    setError(false);
    try {
      const story = await createStoryFromInput(text);
      setCreatedStory(story);
      setIdeaInput('');
    } catch {
      setError(true);
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        title="Create Story"
        description="Create stories and ask the AI product owner what to build or improve next."
      />

      {error && <ErrorNote>Could not reach the product-owner backend.</ErrorNote>}

      <Card className="mt-6">
        <h3 className="flex items-center gap-2 text-sm font-semibold">
          <Wand2 aria-hidden className="h-4 w-4 text-primary" />
          Tell the product owner
        </h3>
        <p className="mt-1 text-xs text-muted">
          Describe a feature or fix in your own words — the AI drafts a story and files it in
          Linear.
        </p>
        <div className="mt-3 flex items-center gap-2">
          <ClearableInput
            value={ideaInput}
            onChange={setIdeaInput}
            onKeyDown={(e) => {
              if (e.key === 'Enter') void onCreateFromInput();
            }}
            placeholder="e.g. Add dark mode to the admin dashboard"
            className="px-3 py-2"
          />
          <Button
            variant="primary"
            onClick={() => void onCreateFromInput()}
            disabled={creating || !ideaInput.trim()}
          >
            {creating ? 'Drafting…' : 'Create story'}
          </Button>
        </div>
        {createdStory && (
          <p className="mt-3 text-sm text-foreground">
            Created <span className="font-medium">{createdStory.identifier}</span> —{' '}
            {createdStory.title}{' '}
            <Badge tone={PRIORITY_TONE[createdStory.priority ?? 4] ?? 'neutral'}>
              {priorityLabel(createdStory.priority)}
            </Badge>
          </p>
        )}
      </Card>

      <div className="mt-6 flex flex-wrap gap-2">
        <Button variant="primary" onClick={() => void onSuggestNext()} disabled={loadingNext}>
          <Sparkles aria-hidden className="h-4 w-4" />
          {loadingNext ? 'Thinking…' : 'Suggest next story'}
        </Button>
        <Button
          variant="outline"
          onClick={() => void onSuggestImprovements()}
          disabled={loadingImprovements}
        >
          <Lightbulb aria-hidden className="h-4 w-4" />
          {loadingImprovements ? 'Thinking…' : 'Propose improvements'}
        </Button>
        <Button variant="outline" onClick={() => void onSuggestStory()} disabled={loadingStory}>
          <Wand2 aria-hidden className="h-4 w-4" />
          {loadingStory ? 'Thinking…' : 'Propose Story'}
        </Button>
      </div>

      {(recommendation || loadingNext) && (
        <Card className="mt-6">
          <h3 className="flex items-center gap-2 text-sm font-semibold">
            <TrendingUp aria-hidden className="h-4 w-4 text-primary" />
            What&apos;s next
          </h3>
          {loadingNext ? (
            <Skeleton rows={2} />
          ) : (
            <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-foreground">
              {recommendation}
            </p>
          )}
          {picks.length > 0 && (
            <ul className="mt-4 space-y-2">
              {picks.map((item) => {
                const decision = nextDecisions[item.identifier];
                return (
                  <li
                    key={item.identifier}
                    className="flex items-center justify-between rounded border border-border bg-surface-muted px-3 py-2"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-foreground">
                        {item.identifier} — {item.title}
                      </p>
                      {item.epic && <p className="text-[11px] text-muted">epic {item.epic}</p>}
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <Badge tone={PRIORITY_TONE[item.priority ?? 4] ?? 'neutral'}>
                        {priorityLabel(item.priority)}
                      </Badge>
                      {decision ? (
                        <Badge tone={decision.decision === 'pick' ? 'success' : 'warning'}>
                          {decision.decision === 'pick' ? '✓ Picked' : '⏸ Later'}
                        </Badge>
                      ) : (
                        <>
                          <Button
                            variant="primary"
                            size="sm"
                            onClick={() => void onNextDecide(item, 'pick')}
                            disabled={nextDeciding === item.identifier}
                          >
                            {nextDeciding === item.identifier ? '…' : 'Pick this now'}
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => void onNextDecide(item, 'later')}
                            disabled={nextDeciding === item.identifier}
                          >
                            For later
                          </Button>
                        </>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      )}

      {(improvements.length > 0 || loadingImprovements) && (
        <Card className="mt-6">
          <h3 className="flex items-center gap-2 text-sm font-semibold">
            <Lightbulb aria-hidden className="h-4 w-4 text-accent" />
            Proposed improvements
          </h3>
          {loadingImprovements ? (
            <Skeleton rows={3} />
          ) : (
            <ul className="mt-3 space-y-2">
              {improvements.map((item) => {
                const decision = decisions[item.title];
                return (
                  <li
                    key={item.title}
                    className="rounded border border-border bg-surface-muted p-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-foreground">{item.title}</p>
                        {item.description && (
                          <p className="mt-0.5 text-xs text-muted">{item.description}</p>
                        )}
                      </div>
                      <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
                        {item.priority !== null && (
                          <Badge tone={PRIORITY_TONE[item.priority] ?? 'neutral'}>
                            {priorityLabel(item.priority)}
                          </Badge>
                        )}
                        {decision ? (
                          <Badge
                            tone={
                              decision.decision === 'approved'
                                ? 'success'
                                : decision.decision === 'denied'
                                  ? 'danger'
                                  : 'warning'
                            }
                          >
                            {decision.decision === 'approved'
                              ? `✓ ${decision.identifier}`
                              : decision.decision === 'denied'
                                ? '✗ Denied'
                                : '⏸ Later'}
                          </Badge>
                        ) : (
                          <>
                            <Button
                              variant="primary"
                              size="sm"
                              onClick={() => void onDecide(item, 'approved')}
                              disabled={deciding === item.title}
                            >
                              {deciding === item.title ? '…' : 'Approve'}
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => void onDecide(item, 'postponed')}
                              disabled={deciding === item.title}
                            >
                              Later
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => void onDecide(item, 'denied')}
                              disabled={deciding === item.title}
                            >
                              Deny
                            </Button>
                          </>
                        )}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      )}

      {(suggestedStory || loadingStory || addedStory) && (
        <Card className="mt-6">
          <h3 className="flex items-center gap-2 text-sm font-semibold">
            <Sparkles aria-hidden className="h-4 w-4 text-primary" />
            Proposed story
          </h3>
          {loadingStory ? (
            <Skeleton rows={3} />
          ) : addedStory ? (
            <p className="mt-2 text-sm text-foreground">
              Added <span className="font-medium">{addedStory.identifier}</span> —{' '}
              {addedStory.title}
            </p>
          ) : suggestedStory ? (
            <div className="mt-2">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-medium text-foreground">{suggestedStory.title}</p>
                {suggestedStory.priority !== null && (
                  <Badge tone={PRIORITY_TONE[suggestedStory.priority] ?? 'neutral'}>
                    {priorityLabel(suggestedStory.priority)}
                  </Badge>
                )}
              </div>
              {suggestedStory.description && (
                <p className="mt-1 whitespace-pre-wrap text-xs text-muted">
                  {suggestedStory.description}
                </p>
              )}
              <div className="mt-3 flex gap-2">
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => void onAddStory()}
                  disabled={addingStory}
                >
                  {addingStory ? 'Adding…' : 'Add to board'}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setSuggestedStory(null)}
                  disabled={addingStory}
                >
                  Discard
                </Button>
              </div>
            </div>
          ) : null}
        </Card>
      )}
    </div>
  );
}
