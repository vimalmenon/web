import { Badge, Button, Card } from './ui';
import type { DecompositionReport } from '../lib/helios';

export function ServiceDecompositionCard({
  report,
  decompBusy,
  candidateBusy,
  createdCandidates,
  onRun,
  onAcceptCandidate,
}: {
  report: DecompositionReport | null;
  decompBusy: boolean;
  candidateBusy: number | null;
  createdCandidates: Record<number, string>;
  onRun: () => void;
  onAcceptCandidate: (index: number) => void;
}) {
  const riskTone = (risk: string): 'success' | 'warning' | 'danger' | 'neutral' => {
    const value = risk.toLowerCase();
    if (value === 'low') return 'success';
    if (value === 'medium') return 'warning';
    if (value === 'high') return 'danger';
    return 'neutral';
  };
  return (
    <Card>
      <div className="mb-4">
        <h2 className="text-lg font-semibold">Microservice decomposition</h2>
        <p className="mt-1 text-sm text-muted">
          Apollo suggests what could be extracted into new microservices (best practices).
        </p>
      </div>

      <Button variant="primary" className="min-h-11" onClick={() => onRun()} disabled={decompBusy}>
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
                      onClick={() => onAcceptCandidate(index)}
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
  );
}
