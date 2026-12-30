import { Badge, Card, EmptyNote, ErrorNote, SummaryBlock } from './ui';
import type { AgentOutcome } from '../lib/agentSelfImprovement';
import { evidenceLinks, formatTimestamp, signalTone } from './agentSelfImprovementHelpers';
import { VitestSummary, type VitestSummaryData } from './VitestSummary';

export function AgentSelfImprovementOutcomes({
  outcomes,
  vitestSummary,
  error,
}: {
  outcomes: AgentOutcome[];
  vitestSummary?: VitestSummaryData | null;
  error?: string | null;
}) {
  return (
    <div className="mt-4 min-w-0">
      {vitestSummary && <VitestSummary summary={vitestSummary} />}
      <SummaryBlock title="Recent outcomes">
        {error ? (
          <ErrorNote>{error}</ErrorNote>
        ) : outcomes.length === 0 ? (
          <EmptyNote>No recent outcomes for this agent yet.</EmptyNote>
        ) : (
          <ul className="mt-2 flex flex-col gap-3" aria-label="Recent agent outcomes">
            {outcomes.map((outcome) => {
              const links = evidenceLinks(outcome);
              return (
                <Card as="li" key={outcome.id} className="min-w-0 p-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={signalTone(outcome.signal)}>{outcome.signal}</Badge>
                    <span className="break-words text-sm font-medium">{outcome.source}</span>
                    {outcome.story_id && (
                      <Badge tone="neutral" wrap>
                        {outcome.story_id}
                      </Badge>
                    )}
                  </div>
                  <p className="mt-1 break-words text-xs text-muted">
                    {formatTimestamp(outcome.timestamp)}
                  </p>
                  {outcome.evidence && (
                    <p className="mt-1 break-words text-sm">{outcome.evidence}</p>
                  )}
                  {links.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {links.map((link, index) => (
                        <a
                          key={link}
                          href={link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-11 items-center rounded-lg px-2 text-sm font-medium text-primary underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                        >
                          <span className="break-all">Evidence link {index + 1}</span>
                        </a>
                      ))}
                    </div>
                  )}
                </Card>
              );
            })}
          </ul>
        )}
      </SummaryBlock>
    </div>
  );
}
