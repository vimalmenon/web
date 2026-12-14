import { useEffect, useState } from 'react';
import {
  approveScopeSimulation,
  getOracleScope,
  rejectScopeSimulation,
  simulateScopeChange,
  type SimulationResult,
} from '../lib/oracle';
import { Badge, Button, Card, EmptyNote, ErrorNote, Skeleton } from './ui';
import ScopeDiffView, { type ScopeSnapshot } from './ScopeDiffView';

function parseList(raw: string): string[] {
  return raw
    .split(/[\n,]/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function joinList(list: string[]): string {
  return list.join('\n');
}

const textareaClass =
  'mt-1 w-full rounded border border-border bg-surface px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none';

export default function ScopeSandbox() {
  const [scopeText, setScopeText] = useState('');
  const [inScope, setInScope] = useState<string[]>([]);
  const [outOfScope, setOutOfScope] = useState<string[]>([]);
  const [currentScope, setCurrentScope] = useState<ScopeSnapshot | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [result, setResult] = useState<SimulationResult | null>(null);
  const [simulating, setSimulating] = useState(false);
  const [approving, setApproving] = useState(false);
  const [confirmingApprove, setConfirmingApprove] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [confirmingReject, setConfirmingReject] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [rejectError, setRejectError] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    void getOracleScope()
      .then((scope) => {
        setScopeText(scope.scope_text);
        setInScope(scope.in_scope);
        setOutOfScope(scope.out_of_scope);
        setCurrentScope({
          scope_text: scope.scope_text,
          in_scope: scope.in_scope,
          out_of_scope: scope.out_of_scope,
        });
        setLoaded(true);
      })
      .catch((err) => {
        setLoadError(err instanceof Error ? err.message : 'Failed to load Oracle scope.');
      });
  }, []);

  const simulate = async () => {
    if (!scopeText.trim() || simulating) return;

    setSimulating(true);
    setError('');
    setRejectError('');
    setResult(null);
    setConfirmingApprove(false);
    setConfirmingReject(false);

    try {
      setResult(
        await simulateScopeChange({
          scope_text: scopeText.trim(),
          in_scope: inScope,
          out_of_scope: outOfScope,
        })
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to simulate scope change.');
    } finally {
      setSimulating(false);
    }
  };

  const approve = async () => {
    if (!result || result.status !== 'staged' || approving) return;

    setApproving(true);
    setError('');

    try {
      setResult(await approveScopeSimulation(result.id));
      setConfirmingApprove(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to approve scope simulation.');
    } finally {
      setApproving(false);
    }
  };

  const reject = async () => {
    if (!result || result.status !== 'staged' || rejecting) return;

    if (rejectReason.trim() === '') {
      setRejectError('A reason is required to reject the change.');
      return;
    }

    setRejecting(true);
    setRejectError('');
    setError('');

    try {
      setResult(await rejectScopeSimulation(result.id, rejectReason.trim()));
      setConfirmingReject(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to reject scope simulation.');
    } finally {
      setRejecting(false);
    }
  };

  const diff = result?.diff ?? null;
  const applied = result?.status === 'applied';
  const rejected = result?.status === 'rejected';
  const canRePreview = error.toLowerCase().includes('re-preview');

  return (
    <div className="space-y-4 break-words">
      <div
        role="status"
        className="rounded-card border border-warning/40 bg-warning/5 p-3 text-sm text-warning"
      >
        Simulation only — no changes saved
      </div>

      {!loaded && !loadError && <Skeleton />}
      {loadError && <ErrorNote>{loadError}</ErrorNote>}

      {loaded && (
        <Card>
          <h2 className="text-xl font-semibold">Scope change sandbox</h2>
          <p className="mt-1 text-sm text-muted">
            Stage and review the impact of a proposed scope change before applying it.
          </p>

          <form
            className="mt-4 space-y-4"
            onSubmit={(event) => {
              event.preventDefault();
              void simulate();
            }}
          >
            <label className="block">
              <span className="text-sm font-medium">Proposed scope description</span>
              <textarea
                rows={6}
                value={scopeText}
                onChange={(event) => setScopeText(event.target.value)}
                aria-label="Proposed scope description"
                className={textareaClass}
              />
            </label>

            <div className="grid gap-4 md:grid-cols-2">
              <label className="block">
                <span className="text-sm font-medium">Proposed in scope</span>
                <textarea
                  rows={4}
                  value={joinList(inScope)}
                  onChange={(event) => setInScope(parseList(event.target.value))}
                  aria-label="Proposed in scope"
                  className={textareaClass}
                />
                <span className="text-xs text-muted">one per line</span>
              </label>

              <label className="block">
                <span className="text-sm font-medium">Proposed out of scope</span>
                <textarea
                  rows={4}
                  value={joinList(outOfScope)}
                  onChange={(event) => setOutOfScope(parseList(event.target.value))}
                  aria-label="Proposed out of scope"
                  className={textareaClass}
                />
                <span className="text-xs text-muted">one per line</span>
              </label>
            </div>

            {error && (
              <>
                <ErrorNote>{error}</ErrorNote>
                {canRePreview && (
                  <Button
                    variant="outline"
                    className="w-full sm:w-auto"
                    onClick={() => void simulate()}
                  >
                    Re-preview
                  </Button>
                )}
              </>
            )}

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <Button
                type="submit"
                variant="primary"
                className="w-full sm:w-auto"
                disabled={simulating || !scopeText.trim()}
              >
                {simulating ? 'Simulating…' : 'Run simulation'}
              </Button>

              <Button
                variant="primary"
                className="w-full sm:w-auto"
                disabled={result?.status !== 'staged' || approving || rejecting}
                onClick={() => setConfirmingApprove(true)}
              >
                Approve
              </Button>

              <Button
                variant="outline"
                className="w-full border-danger text-danger hover:bg-danger/10 sm:w-auto"
                disabled={result?.status !== 'staged' || approving || rejecting}
                onClick={() => {
                  setRejectError('');
                  setConfirmingReject(true);
                }}
              >
                Reject
              </Button>
            </div>

            {simulating && <Skeleton />}

            {result?.status === 'invalid' && (
              <div
                role="alert"
                className="space-y-2 rounded-card border border-danger/30 bg-danger/5 p-3 text-sm text-danger"
              >
                {result.errors.map((item, index) => (
                  <p key={`${item.feature}-${index}`}>
                    <strong>{item.feature}:</strong> {item.message}
                  </p>
                ))}
              </div>
            )}

            {confirmingApprove && result?.status === 'staged' && (
              <div className="flex flex-col gap-2 rounded-card border border-border bg-surface-muted/40 p-3 text-sm sm:flex-row sm:items-center">
                <span>Approve this scope change?</span>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => void approve()}
                  disabled={approving}
                  className="w-full sm:w-auto"
                >
                  {approving ? 'Approving…' : 'Confirm'}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setConfirmingApprove(false)}
                  disabled={approving}
                  className="w-full sm:w-auto"
                >
                  Cancel
                </Button>
              </div>
            )}

            {confirmingReject && result?.status === 'staged' && (
              <div className="space-y-3 rounded-card border border-border bg-surface-muted/40 p-3 text-sm">
                <label className="block">
                  <span className="font-medium">Rejection reason</span>
                  <textarea
                    rows={3}
                    value={rejectReason}
                    onChange={(event) => setRejectReason(event.target.value)}
                    aria-label="Rejection reason"
                    className={textareaClass}
                  />
                </label>
                {rejectError && <ErrorNote>{rejectError}</ErrorNote>}
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => void reject()}
                    disabled={rejecting}
                    className="w-full border-danger text-danger hover:bg-danger/10 sm:w-auto"
                  >
                    {rejecting ? 'Rejecting…' : 'Confirm reject'}
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setConfirmingReject(false)}
                    disabled={rejecting}
                    className="w-full sm:w-auto"
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            )}

            {applied && (
              <Card className="bg-surface-muted/40 text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="success">Applied</Badge>
                </div>
                <div className="mt-2 space-y-1 text-muted">
                  <p>Approved by {result.approver ?? '—'}</p>
                  <p className="break-all">Diff hash {result.diff_hash ?? '—'}</p>
                  <p>Version {result.applied_version ?? '—'}</p>
                  <p className="break-all">Audit {result.audit_ref ?? '—'}</p>
                </div>
              </Card>
            )}

            {rejected && (
              <Card className="bg-surface-muted/40 text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="danger">Rejected</Badge>
                  <span>{result.rejection_reason ?? '—'}</span>
                </div>
                <p className="mt-2 text-muted">Rejected by {result.rejected_by ?? '—'}</p>
              </Card>
            )}
          </form>
        </Card>
      )}

      {result && diff && currentScope && (
        <ScopeDiffView
          current={currentScope}
          proposed={{
            scope_text: result.proposed_scope_text,
            in_scope: result.proposed_in_scope,
            out_of_scope: result.proposed_out_of_scope,
          }}
        />
      )}

      {diff && (
        <>
          <Card>
            <h3 className="text-lg font-semibold">Affected features</h3>
            {diff.features.added.length === 0 && diff.features.removed.length === 0 ? (
              <div className="mt-3">
                <EmptyNote>No feature changes</EmptyNote>
              </div>
            ) : (
              <div className="mt-3 space-y-2 text-sm">
                {diff.features.added.map((feature) => (
                  <div key={`added-${feature}`} className="flex flex-wrap items-center gap-2">
                    <span aria-hidden>+</span>
                    <span>Added</span>
                    <Badge tone="success" className="break-words">
                      {feature}
                    </Badge>
                  </div>
                ))}
                {diff.features.removed.map((feature) => (
                  <div key={`removed-${feature}`} className="flex flex-wrap items-center gap-2">
                    <span aria-hidden>−</span>
                    <span>Removed</span>
                    <Badge tone="danger" className="break-words">
                      {feature}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card>
            <h3 className="text-lg font-semibold">Affected stories</h3>
            {diff.stories.length === 0 ? (
              <div className="mt-3">
                <EmptyNote>No affected stories</EmptyNote>
              </div>
            ) : (
              <div className="mt-3 space-y-2">
                {diff.stories.map((story) => (
                  <div key={story.identifier} className="flex flex-wrap items-center gap-2 text-sm">
                    <span className="break-words font-medium">{story.identifier}</span>
                    <span className="break-words">{story.title}</span>
                    <Badge tone={story.effect === 'orphaned' ? 'danger' : 'warning'}>
                      {story.effect}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
            <p className="mt-3 text-sm text-muted">
              {diff.orphaned_count} orphaned · {diff.reclassified_count} reclassified
            </p>
          </Card>

          <Card>
            <h3 className="text-lg font-semibold">Affected focus areas</h3>
            {diff.focus_areas.length === 0 ? (
              <div className="mt-3">
                <EmptyNote>No affected focus areas</EmptyNote>
              </div>
            ) : (
              <div className="mt-3 space-y-2 text-sm">
                {diff.focus_areas.map((area) => (
                  <div key={area.name} className="flex flex-wrap items-center gap-2">
                    <span className="break-words font-medium">{area.name}</span>
                    {area.feature && (
                      <span className="break-words text-muted">({area.feature})</span>
                    )}
                    <span>{area.effect}</span>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </>
      )}
    </div>
  );
}
