import { useEffect, useState } from 'react';
import { getOracleScope, rollbackScope, updateOracleScope, type OracleScope } from '../lib/oracle';
import { Badge, Button, Card, ErrorNote, Skeleton } from './ui';

function parseList(raw: string): string[] {
  return raw
    .split(/[\n,]/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function joinList(list: string[]): string {
  return list.join('\n');
}

export default function OracleScopeEditor() {
  const [scope, setScope] = useState<OracleScope | null>(null);
  const [text, setText] = useState('');
  const [inScope, setInScope] = useState<string[]>([]);
  const [outOfScope, setOutOfScope] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [reverting, setReverting] = useState<number | null>(null);

  useEffect(() => {
    void getOracleScope()
      .then((loaded) => {
        setScope(loaded);
        setText(loaded.scope_text);
        setInScope(loaded.in_scope);
        setOutOfScope(loaded.out_of_scope);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Failed to load Oracle scope.');
      });
  }, []);

  const revert = async (version: number) => {
    if (reverting !== null) return;
    if (!window.confirm(`Revert Oracle scope to v${version}? This creates a new version.`)) return;

    setReverting(version);
    setError('');

    try {
      const updated = await rollbackScope(version);
      setScope(updated);
      setText(updated.scope_text);
      setInScope(updated.in_scope);
      setOutOfScope(updated.out_of_scope);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to revert Oracle scope.');
    } finally {
      setReverting(null);
    }
  };

  const save = async () => {
    if (!text.trim()) {
      setError('Scope description cannot be empty.');
      return;
    }

    setSaving(true);
    setError('');

    try {
      const updated = await updateOracleScope({
        scope_text: text.trim(),
        in_scope: inScope,
        out_of_scope: outOfScope,
      });

      setScope(updated);
      setText(updated.scope_text);
      setInScope(updated.in_scope);
      setOutOfScope(updated.out_of_scope);
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save Oracle scope.');
    } finally {
      setSaving(false);
    }
  };

  if (scope === null) {
    return error ? <ErrorNote>{error}</ErrorNote> : <Skeleton />;
  }

  return (
    <div className="space-y-4">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-xl font-semibold">Oracle scope</h2>
          <Badge tone="info">v{scope.version}</Badge>
          {scope.updated_by && (
            <span className="text-sm text-muted">updated by {scope.updated_by}</span>
          )}
          {scope.updated_at && <span className="text-sm text-muted">@ {scope.updated_at}</span>}
        </div>
        <p className="mt-1 text-sm text-muted">
          What the Business Oracle is in scope for. Editable — saved as a new version, no redeploy.
        </p>
      </div>

      <Card>
        {error && <ErrorNote>{error}</ErrorNote>}

        <div className={error ? 'mt-4 space-y-4' : 'space-y-4'}>
          <label className="block">
            <span className="text-sm font-medium">Scope description</span>
            <textarea
              rows={6}
              value={text}
              onChange={(event) => setText(event.target.value)}
              aria-label="Scope description"
              className="mt-1 w-full rounded border border-border bg-surface px-3 py-2 font-mono text-sm text-foreground focus:border-primary focus:outline-none"
            />
          </label>

          <div className="grid gap-4 md:grid-cols-2">
            <label className="block">
              <span className="text-sm font-medium">In scope</span>
              <textarea
                rows={4}
                value={joinList(inScope)}
                onChange={(event) => setInScope(parseList(event.target.value))}
                aria-label="In scope"
                className="mt-1 w-full rounded border border-border bg-surface px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none"
              />
              <span className="text-xs text-muted">one per line</span>
            </label>

            <label className="block">
              <span className="text-sm font-medium">Out of scope</span>
              <textarea
                rows={4}
                value={joinList(outOfScope)}
                onChange={(event) => setOutOfScope(parseList(event.target.value))}
                aria-label="Out of scope"
                className="mt-1 w-full rounded border border-border bg-surface px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none"
              />
              <span className="text-xs text-muted">one per line</span>
            </label>
          </div>

          <div className="rounded-card border border-border bg-surface-muted/40 p-3">
            <h3 className="text-sm font-medium">Preview</h3>
            <div className="mt-2 space-y-2">
              <div>
                <p className="text-xs font-medium text-muted">In scope</p>
                {inScope.length > 0 ? (
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    {inScope.map((item) => (
                      <Badge key={item} tone="success">
                        {item}
                      </Badge>
                    ))}
                  </div>
                ) : (
                  <p className="mt-1 text-sm text-muted">No in-scope items listed.</p>
                )}
              </div>

              <div>
                <p className="text-xs font-medium text-muted">Out of scope</p>
                {outOfScope.length > 0 ? (
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    {outOfScope.map((item) => (
                      <Badge key={item} tone="neutral">
                        {item}
                      </Badge>
                    ))}
                  </div>
                ) : (
                  <p className="mt-1 text-sm text-muted">No out-of-scope items listed.</p>
                )}
              </div>
            </div>
          </div>

          {inScope.length === 0 && (
            <p className="text-sm text-warning">Warning: no in-scope items are listed.</p>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <Button variant="primary" onClick={() => void save()} disabled={saving}>
              {saving ? 'Saving…' : 'Save scope'}
            </Button>
            {saved && <span className="text-sm text-success">Saved ✓</span>}
          </div>
        </div>
      </Card>

      {scope.history.length > 0 && (
        <Card>
          <h3 className="text-lg font-semibold">History</h3>
          <ul className="mt-3 space-y-2 text-sm text-muted">
            {scope.history.map((entry, index) => (
              <li
                key={`${String(entry.version)}-${index}`}
                className="flex items-center justify-between gap-3"
              >
                <span className="break-words">
                  v{String(entry.version)} — {String(entry.updated_by)} @ {String(entry.updated_at)}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={reverting !== null}
                  onClick={() => void revert(Number(entry.version))}
                  aria-label={`Revert to v${String(entry.version)}`}
                >
                  {reverting === Number(entry.version) ? 'Reverting…' : 'Revert'}
                </Button>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
