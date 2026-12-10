import { Button } from './index';

export interface StorySpecValues {
  acceptance_criteria: string;
  test_notes: string;
}

export function StorySpecs({
  identifier,
  values,
  loading = false,
  readOnly = false,
  saving = false,
  onChange,
  onSave,
}: {
  identifier: string;
  values: StorySpecValues;
  loading?: boolean;
  readOnly?: boolean;
  saving?: boolean;
  onChange?: (values: StorySpecValues) => void;
  onSave?: () => void;
}) {
  return (
    <div className="mt-4 space-y-3">
      <h4 className="text-xs font-semibold uppercase tracking-wide text-muted">Specs</h4>
      {loading ? (
        <p className="text-sm text-muted">Loading specs…</p>
      ) : readOnly ? (
        <div className="space-y-3">
          <ReadOnlySpec label="Acceptance criteria" value={values.acceptance_criteria} />
          <ReadOnlySpec label="Test notes" value={values.test_notes} />
        </div>
      ) : (
        <>
          <label className="block text-xs font-medium text-muted">
            Acceptance criteria
            <textarea
              id={`acceptance-criteria-${identifier}`}
              value={values.acceptance_criteria}
              onChange={(event) =>
                onChange?.({ ...values, acceptance_criteria: event.target.value })
              }
              placeholder="e.g. Given/When/Then…"
              rows={3}
              className="mt-1 w-full rounded border border-border bg-surface px-3 py-2 text-sm text-foreground placeholder:text-muted focus:border-primary focus:outline-none"
            />
          </label>
          <label className="block text-xs font-medium text-muted">
            Test notes
            <textarea
              id={`test-notes-${identifier}`}
              value={values.test_notes}
              onChange={(event) => onChange?.({ ...values, test_notes: event.target.value })}
              placeholder="Manual test steps, edge cases…"
              rows={3}
              className="mt-1 w-full rounded border border-border bg-surface px-3 py-2 text-sm text-foreground placeholder:text-muted focus:border-primary focus:outline-none"
            />
          </label>
          <Button
            variant="primary"
            size="sm"
            className="w-full sm:w-auto"
            onClick={onSave}
            disabled={saving || !onSave}
          >
            {saving ? 'Saving…' : 'Save specs'}
          </Button>
        </>
      )}
    </div>
  );
}

function ReadOnlySpec({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs font-medium text-muted">{label}</p>
      <p className="mt-1 whitespace-pre-wrap break-words text-sm text-foreground">
        {value || 'Not provided.'}
      </p>
    </div>
  );
}
