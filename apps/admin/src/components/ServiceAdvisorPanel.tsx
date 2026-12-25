import { useEffect, useState } from 'react';
import { Badge, Button, Card, ClearableInput, EmptyNote, Skeleton } from './ui';
import {
  acceptDecompositionCandidate,
  acceptServiceProposal,
  dismissServiceProposal,
  generateDecomposition,
  listServiceProposals,
  proposeServiceChanges,
  type DecompositionReport,
  type ServiceProposal,
} from '../lib/helios';

function riskTone(risk: string): 'success' | 'warning' | 'danger' | 'neutral' {
  const value = risk.toLowerCase();
  if (value === 'low') return 'success';
  if (value === 'medium') return 'warning';
  if (value === 'high') return 'danger';
  return 'neutral';
}

export default function ServiceAdvisorPanel() {
  const [serviceInput, setServiceInput] = useState('');
  const [focusInput, setFocusInput] = useState('');
  const [proposals, setProposals] = useState<ServiceProposal[] | null>(null);
  const [generating, setGenerating] = useState(false);
  const [actionBusy, setActionBusy] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [note, setNote] = useState('');
  const [report, setReport] = useState<DecompositionReport | null>(null);
  const [decompBusy, setDecompBusy] = useState(false);
  const [createdCandidates, setCreatedCandidates] = useState<Record<number, string>>({});
  const [candidateBusy, setCandidateBusy] = useState<number | null>(null);

  const refreshProposals = async () => {
    try {
      setProposals(await listServiceProposals());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load service proposals.');
      setProposals([]);
    }
  };

  useEffect(() => {
    void refreshProposals();
  }, []);

  const generateProposals = async () => {
    const service = serviceInput.trim();
    if (!service) return;

    setGenerating(true);
    setError('');
    setNote('');

    try {
      const generated = await proposeServiceChanges(service, focusInput.trim());
      await refreshProposals();
      if (generated.length === 0) setNote('No proposals generated.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate service proposals.');
    } finally {
      setGenerating(false);
    }
  };

  const acceptProposal = async (id: string) => {
    setActionBusy(id);
    setError('');

    try {
      const result = await acceptServiceProposal(id);
      setNote(`Created ${result.identifier ?? 'story'}.`);
      await refreshProposals();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to accept proposal.');
    } finally {
      setActionBusy(null);
    }
  };

  const dismissProposal = async (id: string) => {
    setActionBusy(id);
    setError('');

    try {
      await dismissServiceProposal(id);
      setNote('Proposal dismissed.');
      await refreshProposals();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to dismiss proposal.');
    } finally {
      setActionBusy(null);
    }
  };

  const runDecomposition = async () => {
    setDecompBusy(true);
    setError('');

    try {
      setReport(await generateDecomposition());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate decomposition analysis.');
    } finally {
      setDecompBusy(false);
    }
  };

  const acceptCandidate = async (index: number) => {
    if (!report) return;
    setCandidateBusy(index);
    setError('');

    try {
      const result = await acceptDecompositionCandidate(report.id, index);
      setCreatedCandidates((prev) => ({ ...prev, [index]: result.identifier ?? 'story' }));
      setNote(`Created ${result.identifier ?? 'story'}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create story from candidate.');
    } finally {
      setCandidateBusy(null);
    }
  };

  return (
    <div className="space-y-4">
      <Card>
        <div className="mb-4">
          <h2 className="text-lg font-semibold">Service change proposals</h2>
          <p className="mt-1 text-sm text-muted">
            Apollo proposes read-only change sets for a microservice&apos;s code and k8s manifests.
            Accept to create a story.
          </p>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          <ClearableInput
            value={serviceInput}
            onChange={setServiceInput}
            placeholder="Service name (e.g. hestia)"
            aria-label="Service"
          />
          <ClearableInput
            value={focusInput}
            onChange={setFocusInput}
            placeholder="Focus (optional)"
            aria-label="Focus"
          />
          <Button
            variant="primary"
            className="min-h-11"
            onClick={() => void generateProposals()}
            disabled={generating}
          >
            {generating ? 'Proposing...' : 'Propose changes'}
          </Button>
          <Button variant="outline" className="min-h-11" onClick={() => void refreshProposals()}>
            Refresh
          </Button>
        </div>

        {error && <p className="mt-2 text-sm text-danger">{error}</p>}
        {note && <p className="mt-2 text-sm text-muted">{note}</p>}

        <div className="mt-4">
          {proposals === null ? (
            <Skeleton />
          ) : proposals.length === 0 ? (
            <EmptyNote>No service proposals yet.</EmptyNote>
          ) : (
            <div className="space-y-3">
              {proposals.map((proposal) => (
                <div key={proposal.id} className="rounded-card border border-border p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <h3 className="font-semibold">{proposal.title}</h3>
                    <div className="flex flex-wrap gap-1.5">
                      <Badge tone="info">{proposal.kind}</Badge>
                      <Badge tone={riskTone(proposal.risk)}>{proposal.risk}</Badge>
                      <Badge>{proposal.effort}</Badge>
                    </div>
                  </div>

                  <p className="mt-2 text-sm">
                    <span className="font-medium">Target:</span> {proposal.target_service}
                  </p>
                  <p className="mt-2 text-sm">{proposal.change_summary}</p>
                  <p className="mt-2 text-sm text-muted">{proposal.rationale}</p>

                  <div className="mt-3 space-y-2 text-sm">
                    <div>
                      <p className="font-medium">Files</p>
                      <ul className="mt-1 space-y-1 font-mono text-xs text-muted">
                        {proposal.files.map((file) => (
                          <li key={file}>{file}</li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <p className="font-medium">Test plan</p>
                      <p className="mt-1 text-muted">{proposal.test_plan}</p>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2">
                    <Button
                      variant="primary"
                      size="sm"
                      className="min-h-11"
                      onClick={() => void acceptProposal(proposal.id)}
                      disabled={actionBusy === proposal.id}
                    >
                      Accept → story
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="min-h-11"
                      onClick={() => void dismissProposal(proposal.id)}
                      disabled={actionBusy === proposal.id}
                    >
                      Dismiss
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </Card>

      <Card>
        <div className="mb-4">
          <h2 className="text-lg font-semibold">Microservice decomposition</h2>
          <p className="mt-1 text-sm text-muted">
            Apollo suggests what could be extracted into new microservices (best practices).
          </p>
        </div>

        <Button
          variant="primary"
          className="min-h-11"
          onClick={() => void runDecomposition()}
          disabled={decompBusy}
        >
          {decompBusy ? 'Analysing...' : 'Analyse'}
        </Button>

        {report ? (
          <div className="mt-4 space-y-4">
            <p>{report.summary}</p>

            {report.candidates.length > 0 && (
              <div className="space-y-3">
                <h3 className="font-semibold">Candidates</h3>
                {report.candidates.map((candidate, index) => (
                  <div
                    key={`${candidate.name}-${candidate.split_from}`}
                    className="rounded-card border border-border p-4"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="font-semibold">{candidate.name}</h4>
                      <span className="text-sm text-muted">split from {candidate.split_from}</span>
                    </div>
                    <p className="mt-2 text-sm">{candidate.why}</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      <Badge tone="info">{candidate.principle}</Badge>
                      <Badge>{candidate.effort}</Badge>
                      <Badge tone={riskTone(candidate.risk)}>{candidate.risk}</Badge>
                    </div>
                    <p className="mt-2 text-sm text-muted">{candidate.migration_sketch}</p>
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <Button
                        variant="primary"
                        size="sm"
                        className="min-h-11"
                        disabled={candidateBusy === index || createdCandidates[index] !== undefined}
                        onClick={() => void acceptCandidate(index)}
                      >
                        {candidateBusy === index ? 'Creating...' : 'Create story'}
                      </Button>
                      {createdCandidates[index] !== undefined && (
                        <span className="text-sm text-success">
                          Created {createdCandidates[index]} ✓
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {report.anti_patterns.length > 0 && (
              <div className="space-y-3">
                <h3 className="font-semibold">Anti-patterns</h3>
                {report.anti_patterns.map((antiPattern) => (
                  <div
                    key={`${antiPattern.service}-${antiPattern.issue}`}
                    className="rounded-card border border-warning bg-warning/5 p-4"
                  >
                    <Badge tone="warning">{antiPattern.service}</Badge>
                    <p className="mt-2 text-sm">{antiPattern.issue}</p>
                    <p className="mt-1 text-sm text-muted">{antiPattern.recommendation}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <p className="mt-3 text-sm text-muted">Run analysis to see decomposition suggestions.</p>
        )}
      </Card>
    </div>
  );
}
