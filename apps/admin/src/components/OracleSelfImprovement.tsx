import { useState } from 'react';
import { Lightbulb } from 'lucide-react';
import { Button, Card, EmptyNote } from './ui';
import { approveProposal, listProposals, proposeImprovements, rejectProposal } from '../lib/oracle';
import type { Proposal } from '../lib/oracle';

interface OracleSelfImprovementProps {
  proposals: Proposal[];
  onProposalsChange: (proposals: Proposal[]) => void;
  onError: (message: string) => void;
}

export default function OracleSelfImprovement({
  proposals,
  onProposalsChange,
  onError,
}: OracleSelfImprovementProps) {
  const [proposingImprovements, setProposingImprovements] = useState(false);
  const [processingProposal, setProcessingProposal] = useState<string | null>(null);
  const [suggestionNote, setSuggestionNote] = useState('');

  const pendingProposals = proposals.filter((proposal) => proposal.status === 'pending');
  const processedProposals = proposals.filter((proposal) => proposal.status !== 'pending');

  const suggestImprovements = async () => {
    if (proposingImprovements) return;
    setProposingImprovements(true);
    setSuggestionNote('');
    try {
      const suggested = await proposeImprovements();
      setSuggestionNote(`${suggested.length} proposals suggested`);
      const nextProposals = await listProposals();
      onProposalsChange(nextProposals);
    } catch {
      onError('Could not propose improvements.');
    } finally {
      setProposingImprovements(false);
    }
  };

  const reviewProposal = async (id: string, approved: boolean) => {
    if (processingProposal !== null) return;
    setProcessingProposal(id);
    try {
      if (approved) {
        await approveProposal(id);
      } else {
        await rejectProposal(id);
      }
      const nextProposals = await listProposals();
      onProposalsChange(nextProposals);
    } catch {
      onError(`Could not ${approved ? 'approve' : 'reject'} the proposal.`);
    } finally {
      setProcessingProposal(null);
    }
  };

  return (
    <Card as="section">
      <div className="flex items-center gap-2">
        <Lightbulb aria-hidden className="h-5 w-5 shrink-0 text-primary" />
        <h3 className="min-w-0 break-words wrap-anywhere text-lg font-semibold">
          Self-improvement
        </h3>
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
                <p className="break-words font-semibold">{proposal.title}</p>
                <p className="mt-1 break-words text-sm text-muted">{proposal.content}</p>
                <p className="mt-2 break-words text-xs text-muted">
                  {proposal.category || 'Uncategorized'} · Priority {proposal.priority}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="min-h-11"
                    disabled={processingProposal !== null}
                    onClick={() => void reviewProposal(proposal.id, true)}
                  >
                    Approve
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="min-h-11"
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
                  <p key={proposal.id} className="break-words">
                    {proposal.title} · {proposal.status}
                  </p>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </Card>
  );
}
