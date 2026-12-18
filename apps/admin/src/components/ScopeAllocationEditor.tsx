import { useEffect, useState } from 'react';
import { Badge, Button, ErrorNote, Input } from '../components/ui';
import { updateAllocations, type ScopeAllocations } from '../lib/oracle';

interface ScopeAllocationEditorProps {
  allocations: ScopeAllocations;
  isAdmin: boolean;
  onSaved: () => Promise<void>;
}

const ALLOCATION_FIELDS = [
  { key: 'admin', label: 'Admin' },
  { key: 'vimalmenon', label: 'Vimal Menon' },
  { key: 'completeautomate', label: 'Complete Automate' },
] as const;

function toInputValues(allocations: ScopeAllocations): Record<string, string> {
  return Object.fromEntries(
    ALLOCATION_FIELDS.map(({ key }) => [key, String(allocations[key] ?? '')])
  );
}

function parseAllocation(value: string): number | null {
  if (!value.trim()) return null;
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed >= 1 && parsed <= 100 ? parsed : null;
}

export default function ScopeAllocationEditor({
  allocations,
  isAdmin,
  onSaved,
}: ScopeAllocationEditorProps) {
  const [values, setValues] = useState(() => toInputValues(allocations));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setValues(toInputValues(allocations));
  }, [allocations]);

  const parsedValues = Object.fromEntries(
    ALLOCATION_FIELDS.map(({ key }) => [key, parseAllocation(values[key] ?? '')])
  ) as Record<string, number | null>;
  const total = ALLOCATION_FIELDS.reduce((sum, { key }) => sum + (parsedValues[key] ?? 0), 0);
  const allValid =
    ALLOCATION_FIELDS.every(({ key }) => parsedValues[key] !== null) && total === 100;
  const unchanged = ALLOCATION_FIELDS.every(({ key }) => parsedValues[key] === allocations[key]);

  const save = async () => {
    if (!isAdmin || !allValid || unchanged || saving) return;
    const nextAllocations: ScopeAllocations = {
      admin: parsedValues.admin ?? 0,
      vimalmenon: parsedValues.vimalmenon ?? 0,
      completeautomate: parsedValues.completeautomate ?? 0,
    };
    setSaving(true);
    setError('');
    setSaved(false);
    try {
      const persisted = await updateAllocations(nextAllocations);
      setValues(toInputValues(persisted));
      await onSaved();
      setSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update allocations.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mt-5 min-w-0">
      <h4 className="break-words text-sm font-semibold">Allocations</h4>
      <p className="mt-1 break-words text-sm text-muted">
        Adjust the share of stories each profile receives. Must total 100.
      </p>
      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {ALLOCATION_FIELDS.map(({ key, label }) => (
          <label key={key} className="min-w-0 text-sm font-medium">
            <span className="break-words">{label}</span>
            {isAdmin ? (
              <Input
                type="number"
                inputMode="numeric"
                min={1}
                max={100}
                step={1}
                value={values[key] ?? ''}
                onChange={(event) => {
                  setValues((current) => ({ ...current, [key]: event.target.value }));
                  setSaved(false);
                }}
                className="mt-1 w-full"
              />
            ) : (
              <span className="mt-1 block break-words text-sm text-muted">
                {allocations[key] ?? '—'}
              </span>
            )}
          </label>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <Badge tone={allValid ? 'success' : 'warning'}>
          {`Total: ${total} / 100`}
          {!allValid && ' — must equal 100'}
        </Badge>
        {isAdmin && (
          <Button
            variant="primary"
            className="w-full sm:w-auto"
            onClick={() => void save()}
            disabled={!isAdmin || !allValid || unchanged || saving}
          >
            {saving ? 'Saving…' : 'Save'}
          </Button>
        )}
        {saved && <Badge tone="success">Saved</Badge>}
      </div>
      {error && (
        <div className="mt-3">
          <ErrorNote>
            <span className="break-words">{error}</span>
          </ErrorNote>
        </div>
      )}
    </div>
  );
}
