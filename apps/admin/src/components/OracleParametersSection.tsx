import { useEffect, useState } from 'react';
import { Badge, Button, Card, EmptyNote, ErrorNote, Input, Select, Skeleton, Textarea } from './ui';
import {
  getOracleParameterVersions,
  getOracleParameters,
  rollbackParameter,
  RISK_APPETITE_VALUES,
  updateOracleParameter,
  type OracleParameter,
  type OracleParameterVersion,
} from '../lib/oracle';

export default function OracleParametersSection() {
  const [parameters, setParameters] = useState<OracleParameter[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [draftValue, setDraftValue] = useState('');
  const [saving, setSaving] = useState(false);
  const [historyKey, setHistoryKey] = useState<string | null>(null);
  const [history, setHistory] = useState<OracleParameterVersion[] | null>(null);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState('');
  const [rollingBack, setRollingBack] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      setParameters(await getOracleParameters());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load Oracle parameters.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const startEdit = (parameter: OracleParameter) => {
    setEditingKey(parameter.key);
    setDraftValue(parameter.value);
  };

  const cancelEdit = () => {
    setEditingKey(null);
    setDraftValue('');
  };

  const save = async (parameter: OracleParameter) => {
    setSaving(true);
    setError('');
    try {
      const updated = await updateOracleParameter(parameter.key, draftValue.trim());
      setParameters(
        (current) => current?.map((item) => (item.key === updated.key ? updated : item)) ?? current
      );
      cancelEdit();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update Oracle parameter.');
    } finally {
      setSaving(false);
    }
  };

  const toggleHistory = async (parameter: OracleParameter) => {
    if (historyKey === parameter.key) {
      setHistoryKey(null);
      setHistory(null);
      return;
    }

    setHistoryKey(parameter.key);
    setHistory(null);
    setHistoryLoading(true);
    setHistoryError('');
    try {
      setHistory(await getOracleParameterVersions(parameter.key));
    } catch (err) {
      setHistoryError(
        err instanceof Error ? err.message : 'Failed to load Oracle parameter history.'
      );
    } finally {
      setHistoryLoading(false);
    }
  };

  const rollback = async (parameter: OracleParameter, version: OracleParameterVersion) => {
    if (rollingBack !== null) return;
    if (
      !window.confirm(
        `Rollback ${parameter.key} to v${version.version}? This creates a new version.`
      )
    ) {
      return;
    }

    const rollbackKey = `${parameter.key}:${version.version}`;
    setRollingBack(rollbackKey);
    setError('');
    try {
      await rollbackParameter(parameter.key, version.version);
      await load();
      setHistory(await getOracleParameterVersions(parameter.key));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to rollback Oracle parameter.');
    } finally {
      setRollingBack(null);
    }
  };

  if (loading) return <Skeleton rows={4} />;

  if (parameters === null || parameters.length === 0) {
    return error ? <ErrorNote>{error}</ErrorNote> : <EmptyNote>No parameters to show.</EmptyNote>;
  }

  return (
    <div className="space-y-4">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-xl font-semibold">Oracle parameters</h2>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void load()}
            aria-label="Refresh parameters"
          >
            Refresh
          </Button>
        </div>
        <p className="mt-1 text-sm text-muted">
          Tunable Oracle settings. Scope rows are read-only — edit them in the scope editor above.
        </p>
      </div>

      {error && <ErrorNote>{error}</ErrorNote>}

      <Card>
        <div className="flex flex-col gap-2" role="group" aria-label="Oracle parameters">
          {parameters.map((parameter) => (
            <div
              key={parameter.key}
              className="flex min-w-0 flex-col gap-2 rounded-lg border border-border bg-surface p-3 sm:flex-row sm:items-center"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="break-words font-medium">
                    {parameter.label || parameter.key}
                  </span>
                  <Badge tone={parameter.kind === 'scope' ? 'info' : 'neutral'}>
                    {parameter.kind}
                  </Badge>
                </div>

                {parameter.description && (
                  <p className="mt-1 break-words text-xs text-muted">{parameter.description}</p>
                )}

                {editingKey === parameter.key && !parameter.read_only ? (
                  parameter.key === 'risk_appetite' ? (
                    <Select
                      value={draftValue}
                      onChange={setDraftValue}
                      options={RISK_APPETITE_VALUES}
                      aria-label={`Edit ${parameter.key}`}
                      className="mt-1 w-full"
                    />
                  ) : parameter.key === 'decision_criteria' ? (
                    <Textarea
                      value={draftValue}
                      onChange={setDraftValue}
                      aria-label={`Edit ${parameter.key}`}
                      className="mt-1"
                    />
                  ) : (
                    <Input
                      type="text"
                      value={draftValue}
                      onChange={(event) => setDraftValue(event.target.value)}
                      aria-label={`Edit ${parameter.key}`}
                      className="mt-1 w-full"
                    />
                  )
                ) : (
                  <p className="mt-1 break-words text-sm text-foreground">{parameter.value}</p>
                )}

                {parameter.updated_at && (
                  <p className="mt-1 text-xs text-muted">
                    updated by {parameter.updated_by || '—'} @ {parameter.updated_at}
                  </p>
                )}
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-2">
                {parameter.read_only ? (
                  <span className="text-xs text-muted">Managed in Scope editor</span>
                ) : editingKey === parameter.key ? (
                  <>
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => void save(parameter)}
                      disabled={saving}
                    >
                      {saving ? 'Saving…' : 'Save'}
                    </Button>
                    <Button variant="outline" size="sm" onClick={cancelEdit}>
                      Cancel
                    </Button>
                  </>
                ) : (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => startEdit(parameter)}
                    aria-label={`Edit ${parameter.key}`}
                  >
                    Edit
                  </Button>
                )}

                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => void toggleHistory(parameter)}
                  aria-label={`History for ${parameter.key}`}
                >
                  {historyKey === parameter.key ? 'Hide history' : 'History'}
                </Button>
              </div>

              {historyKey === parameter.key && (
                <div className="w-full">
                  {historyLoading ? (
                    <Skeleton rows={2} />
                  ) : historyError ? (
                    <ErrorNote>{historyError}</ErrorNote>
                  ) : history && history.length === 0 ? (
                    <EmptyNote>No history yet.</EmptyNote>
                  ) : (
                    <ul className="mt-2 space-y-1 text-sm">
                      {history?.map((version) => (
                        <li
                          key={version.version}
                          className="flex flex-wrap items-center justify-between gap-2 break-words"
                        >
                          <span className="flex min-w-0 flex-wrap items-center gap-2">
                            <Badge tone="neutral">v{version.version}</Badge>
                            <span className="break-words">{version.value}</span>
                          </span>
                          <span className="flex flex-wrap items-center gap-2 text-xs text-muted">
                            <span>
                              {version.updated_by} @ {version.updated_at}
                              {version.is_current ? ' (current)' : ''}
                            </span>
                            {!version.is_current && (
                              <Button
                                variant="outline"
                                size="sm"
                                aria-label={`Rollback ${parameter.key} to v${version.version}`}
                                disabled={rollingBack !== null}
                                onClick={() => void rollback(parameter, version)}
                              >
                                {rollingBack === `${parameter.key}:${version.version}`
                                  ? 'Rolling back…'
                                  : 'Rollback'}
                              </Button>
                            )}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

// TODO(a11y-contrast, COM-2141): WCAG AA contrast / colour-only audit of
// OracleParametersSection.tsx (audit 2026-12-18). Contrast failures:
// - `border-border` #e2e8f0 on `bg-surface` #ffffff = 1.23:1 (< 3:1 UI
//   boundary) for the parameter row/card borders.
// Passing: text-muted #64748b on bg-surface 4.76:1, text-foreground 17.85:1,
// Badge kind text (info/neutral) >= 4.68:1 on tint.
// Colour-only signalling: none found — `kind` Badges render visible text
// labels; no status dots or colour-only indicators.
