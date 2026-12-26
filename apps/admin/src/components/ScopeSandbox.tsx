import { Badge, Button, Card, ErrorNote, Skeleton } from './ui';
import ScopeDiffView from './ScopeDiffView';
import { ScopeSandboxResults } from './ScopeSandboxResults';
import { useScopeSandbox } from './useScopeSandbox';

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
  const {
    scopeText,
    setScopeText,
    inScope,
    setInScope,
    outOfScope,
    setOutOfScope,
    currentScope,
    loaded,
    loadError,
    result,
    simulating,
    approving,
    confirmingApprove,
    setConfirmingApprove,
    rejecting,
    confirmingReject,
    setConfirmingReject,
    rejectReason,
    setRejectReason,
    rejectError,
    setRejectError,
    error,
    simulate,
    approve,
    reject,
  } = useScopeSandbox();

  const diff = result?.diff ?? null;
  const applied = result?.status === 'applied';
  const rejected = result?.status === 'rejected';
  const canRePreview = error.toLowerCase().includes('re-preview');

  return (
    <div className="space-y-4 break-words">
      <div
        role="status"
        className="rounded-card border border-warning bg-warning/5 p-3 text-sm text-warning"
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
                className="space-y-2 rounded-card border border-danger bg-danger/5 p-3 text-sm text-danger"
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

      {diff && <ScopeSandboxResults diff={diff} />}
    </div>
  );
}
