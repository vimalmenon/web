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
const MIN_ALLOCATION = 10;
const MAX_SWING = 10;

function toInputValues(allocations: ScopeAllocations): Record<string, string> {
  return Object.fromEntries(
    ALLOCATION_FIELDS.map(({ key }) => [key, String(allocations[key] ?? '')])
  );
}

function parseAllocation(value: string): number | null {
  if (!value.trim()) return null;
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed >= 0 && parsed <= 100 ? parsed : null;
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
  const fieldErrors = Object.fromEntries(
    ALLOCATION_FIELDS.map(({ key }) => {
      const value = parsedValues[key];
      const stored = allocations[key];
      let message = '';
      if (value === null) {
        message = 'Enter a whole number from 10 to 100.';
      } else if (value < MIN_ALLOCATION) {
        message = `Minimum 10% per profile — entered ${value}%.`;
      } else if (typeof stored === 'number' && Math.abs(value - stored) > MAX_SWING) {
        message = `Max 10-point swing per save — stored ${stored}%, entered ${value}%.`;
      }
      return [key, message];
    })
  ) as Record<string, string>;
  const hasFieldErrors = ALLOCATION_FIELDS.some(({ key }) => fieldErrors[key] !== '');
  const sumValid =
    ALLOCATION_FIELDS.every(({ key }) => parsedValues[key] !== null) && total === 100;
  const allValid = !hasFieldErrors && sumValid;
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
      <p className="mt-1 break-words text-xs text-muted">
        Each profile must be at least 10%, each value can change by at most 10 points from its
        stored allocation per save, and all three values must total 100.
      </p>
      <div className="mt-3 grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-3">
        {ALLOCATION_FIELDS.map(({ key, label }) => {
          const id = `scope-allocation-${key}`;
          const hintId = `${id}-hint`;
          const errorId = `${id}-error`;
          const fieldError = fieldErrors[key];

          return (
            <div key={key} className="min-w-0">
              <label htmlFor={id} className="block break-words text-sm font-medium">
                {label}
              </label>
              {isAdmin ? (
                <>
                  <Input
                    id={id}
                    type="number"
                    inputMode="numeric"
                    min={MIN_ALLOCATION}
                    max={100}
                    step={1}
                    value={values[key] ?? ''}
                    aria-describedby={`${hintId}${fieldError ? ` ${errorId}` : ''}`}
                    aria-invalid={fieldError ? true : undefined}
                    onChange={(event) => {
                      setValues((current) => ({ ...current, [key]: event.target.value }));
                      setSaved(false);
                    }}
                    className="mt-1 min-h-11 w-full"
                  />
                  <p id={hintId} className="mt-1 break-words text-xs text-muted">
                    {`Minimum 10% per profile · Max 10-point change from stored ${allocations[key]}% per save · All three profiles must total 100.`}
                  </p>
                  {fieldError && (
                    <p id={errorId} className="mt-1 break-words text-xs font-medium text-danger">
                      {fieldError}
                    </p>
                  )}
                </>
              ) : (
                <span className="mt-1 block break-words text-sm text-muted">
                  {allocations[key] ?? '—'}
                </span>
              )}
            </div>
          );
        })}
      </div>
      <div className="mt-3 flex min-w-0 flex-wrap items-center gap-3">
        <div
          role="status"
          aria-live="polite"
          id="scope-allocation-total-rule"
          className="flex min-w-0 flex-wrap items-center gap-2"
        >
          <Badge tone={sumValid ? 'success' : 'warning'} wrap>
            {`Total: ${total} / 100`}
            {!sumValid && ' — must equal 100'}
          </Badge>
          <span className="min-w-0 break-words text-xs text-muted">
            {`The three profiles must total 100 (currently ${total}).`}
          </span>
        </div>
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
