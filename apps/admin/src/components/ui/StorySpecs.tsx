import { useState } from 'react';

import { Button } from './index';

export interface StorySpecValues {
  acceptance_criteria: string;
  test_notes: string;
  copilot_prompt: string;
  blocked_by: string[];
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
  const [copied, setCopied] = useState(false);

  const copyPrompt = () => {
    void navigator.clipboard.writeText(values.copilot_prompt);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  };

  const copyButton = values.copilot_prompt ? (
    <Button variant="outline" size="sm" className="mt-2 w-full sm:w-auto" onClick={copyPrompt}>
      {copied ? 'Copied!' : 'Copy prompt'}
    </Button>
  ) : null;

  return (
    <div className="mt-4 space-y-3">
      <h4 className="text-xs font-semibold uppercase tracking-wide text-muted">Specs</h4>
      {loading ? (
        <p className="text-sm text-muted">Loading specs…</p>
      ) : readOnly ? (
        <div className="space-y-3">
          <ReadOnlySpec label="Acceptance criteria" value={values.acceptance_criteria} />
          <ReadOnlySpec label="Test notes" value={values.test_notes} />
          <ReadOnlySpec label="Blocked by" value={values.blocked_by.join(', ')} />
          {values.copilot_prompt ? (
            <div>
              <p className="text-xs font-medium text-muted">Copilot prompt</p>
              <p className="mt-1 whitespace-pre-wrap break-words text-sm text-foreground">
                {values.copilot_prompt}
              </p>
              {copyButton}
            </div>
          ) : null}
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
          <label className="block text-xs font-medium text-muted">
            Blocked by
            <input
              type="text"
              id={`blocked-by-${identifier}`}
              value={values.blocked_by.join(', ')}
              onChange={(event) =>
                onChange?.({
                  ...values,
                  blocked_by: event.target.value
                    .split(',')
                    .map((s) => s.trim())
                    .filter(Boolean),
                })
              }
              placeholder="Comma-separated story IDs, e.g. COM-188, COM-186"
              className="mt-1 w-full rounded border border-border bg-surface px-3 py-2 text-sm text-foreground placeholder:text-muted focus:border-primary focus:outline-none"
            />
          </label>
          <div>
            <label className="block text-xs font-medium text-muted">
              Copilot prompt
              <textarea
                id={`copilot-prompt-${identifier}`}
                value={values.copilot_prompt}
                onChange={(event) => onChange?.({ ...values, copilot_prompt: event.target.value })}
                placeholder="Optional Copilot prompt a user can run to implement this story…"
                rows={3}
                className="mt-1 w-full rounded border border-border bg-surface px-3 py-2 text-sm text-foreground placeholder:text-muted focus:border-primary focus:outline-none"
              />
            </label>
            {copyButton}
          </div>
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
