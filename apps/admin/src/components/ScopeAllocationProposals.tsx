import { useEffect, useState } from 'react';
import { Badge, Button, EmptyNote, ErrorNote, Skeleton } from './ui';
import {
  applyAllocationProposal,
  listAllocationProposals,
  rejectAllocationProposal,
  type AllocationProposal,
} from '../lib/oracle';

const PROFILE_FIELDS = [
  { key: 'admin', label: 'Admin' },
  { key: 'vimalmenon', label: 'Vimal Menon' },
  { key: 'completeautomate', label: 'Complete Automate' },
] as const;

type BusyAction = {
  id: string;
  action: 'apply' | 'reject';
} | null;

function asNumber(value: unknown): number | null {
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function signalSummary(proposal: AllocationProposal): string {
  const parts = PROFILE_FIELDS.flatMap(({ key, label }) => {
    const signal = proposal.signal_snapshot[key];
    if (!signal || typeof signal !== 'object') return [];

    const openVolume = asNumber((signal as Record<string, unknown>).open_volume);
    return openVolume === null ? [] : [`${label} ${openVolume} open`];
  });

  const unattributed = asNumber(proposal.signal_snapshot.unattributed);
  if (unattributed !== null) parts.push(`${unattributed} unattributed`);

  return parts.join(' · ');
}

export default function ScopeAllocationProposals({
  isAdmin,
  onApplied,
}: {
  isAdmin: boolean;
  onApplied: () => Promise<void>;
}) {
  const [proposals, setProposals] = useState<AllocationProposal[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyAction, setBusyAction] = useState<BusyAction>(null);

  useEffect(() => {
    if (!isAdmin) return;

    const loadProposals = async () => {
      setLoading(true);
      setError('');
      try {
        setProposals(await listAllocationProposals());
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load allocation proposals.');
      } finally {
        setLoading(false);
      }
    };

    void loadProposals();
  }, [isAdmin]);

  if (!isAdmin) return null;

  const review = async (proposal: AllocationProposal, action: 'apply' | 'reject') => {
    if (busyAction !== null) return;

    setBusyAction({ id: proposal.id, action });
    setError('');
    try {
      if (action === 'apply') {
        await applyAllocationProposal(proposal.id);
        setProposals((current) => current.filter((item) => item.id !== proposal.id));
        await onApplied();
      } else {
        await rejectAllocationProposal(proposal.id);
        setProposals((current) => current.filter((item) => item.id !== proposal.id));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : `Failed to ${action} allocation proposal.`);
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <div className="mt-5 min-w-0">
      <h4 className="break-words text-sm font-semibold">Pending allocation proposals</h4>

      {loading ? (
        <div className="mt-3">
          <Skeleton rows={2} />
        </div>
      ) : error && proposals.length === 0 ? (
        <div className="mt-3">
          <ErrorNote>
            <span className="break-words">{error}</span>
          </ErrorNote>
        </div>
      ) : proposals.length === 0 ? (
        <div className="mt-3">
          <EmptyNote>No pending allocation proposals.</EmptyNote>
        </div>
      ) : (
        <div className="mt-3 space-y-3">
          {error && (
            <ErrorNote>
              <span className="break-words">{error}</span>
            </ErrorNote>
          )}

          {proposals.map((proposal) => {
            const signal = signalSummary(proposal);

            return (
              <div key={proposal.id} className="min-w-0 rounded-lg border border-border p-3">
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {PROFILE_FIELDS.map(({ key, label }) => {
                    const current = proposal.current[key];
                    const proposed = proposal.proposed[key];
                    const delta = proposed - current;

                    return (
                      <div key={key} className="min-w-0">
                        <p className="break-words text-sm font-medium">{label}</p>
                        <div className="mt-1 flex flex-wrap items-center gap-2">
                          <Badge tone="neutral">
                            {current} → {proposed}
                          </Badge>
                          <Badge tone={delta > 0 ? 'success' : delta < 0 ? 'danger' : 'neutral'}>
                            {delta > 0 ? `+${delta}` : delta}
                          </Badge>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <p className="mt-3 break-words text-sm text-muted">{proposal.rationale}</p>
                {signal && <p className="mt-2 break-words text-sm text-muted">{signal}</p>}

                <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                  <Button
                    variant="primary"
                    className="min-h-11 w-full sm:w-auto"
                    disabled={busyAction !== null}
                    onClick={() => void review(proposal, 'apply')}
                  >
                    {busyAction?.id === proposal.id && busyAction.action === 'apply'
                      ? 'Applying…'
                      : 'Apply'}
                  </Button>
                  <Button
                    variant="outline"
                    className="min-h-11 w-full sm:w-auto"
                    disabled={busyAction !== null}
                    onClick={() => void review(proposal, 'reject')}
                  >
                    {busyAction?.id === proposal.id && busyAction.action === 'reject'
                      ? 'Rejecting…'
                      : 'Reject'}
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
