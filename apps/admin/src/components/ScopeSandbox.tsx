import { useEffect, useState } from 'react';
import {
  applyScopeSimulation,
  getOracleScope,
  simulateScopeChange,
  type SimulationResult,
} from '../lib/oracle';
import { Badge, Button, Card, EmptyNote, ErrorNote, Skeleton } from './ui';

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
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [result, setResult] = useState<SimulationResult | null>(null);
  const [simulating, setSimulating] = useState(false);
  const [applying, setApplying] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    void getOracleScope()
      .then((scope) => {
        setScopeText(scope.scope_text);
        setInScope(scope.in_scope);
        setOutOfScope(scope.out_of_scope);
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
    setResult(null);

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

  const apply = async () => {
    if (!result || result.status !== 'staged' || applying) return;

    setApplying(true);
    setError('');

    try {
      setResult(await applyScopeSimulation(result.id));
      setConfirming(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to apply scope change.');
    } finally {
      setApplying(false);
    }
  };

  const diff = result?.status === 'staged' ? result.diff : null;
  const applied = result?.status === 'applied';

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

            {error && <ErrorNote>{error}</ErrorNote>}

            <div className="flex flex-wrap items-center gap-3">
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
                disabled={result?.status !== 'staged' || applying || applied}
                onClick={() => setConfirming(true)}
              >
                {applied ? 'Applied' : 'Apply'}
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

            {confirming && result?.status === 'staged' && (
              <div className="flex flex-wrap items-center gap-3 rounded-card border border-border bg-surface-muted/40 p-3 text-sm">
                <span>Apply this scope change?</span>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => void apply()}
                  disabled={applying}
                >
                  {applying ? 'Applying…' : 'Confirm'}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setConfirming(false)}
                  disabled={applying}
                >
                  Cancel
                </Button>
              </div>
            )}

            {applied && (
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <Badge tone="success">Applied</Badge>
                <span>Audit: {result.audit_ref ?? '—'}</span>
                <span>Version: {result.applied_version ?? '—'}</span>
              </div>
            )}
          </form>
        </Card>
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
              <div className="mt-3 flex flex-wrap gap-2">
                {diff.features.added.map((feature) => (
                  <Badge key={`added-${feature}`} tone="success">
                    {feature}
                  </Badge>
                ))}
                {diff.features.removed.map((feature) => (
                  <Badge key={`removed-${feature}`} tone="danger">
                    {feature}
                  </Badge>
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
                    <span className="font-medium">{story.identifier}</span>
                    <span>{story.title}</span>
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
                    <span className="font-medium">{area.name}</span>
                    {area.feature && <span className="text-muted">({area.feature})</span>}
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
