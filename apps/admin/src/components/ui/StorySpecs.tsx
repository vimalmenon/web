import { useEffect, useState } from 'react';

import { Button, Input } from './index';
import type { StorySpecs as StoredStorySpecs } from '../../lib/helios';

export interface StorySpecValues {
  acceptance_criteria: string;
  test_notes: string;
  copilot_prompt: string;
  blocked_by: string[];
  test_evidence: string[];
}

export function toSpecDraft(specs: Partial<StoredStorySpecs>): StorySpecValues {
  return {
    acceptance_criteria: specs.acceptance_criteria ?? '',
    test_notes: specs.test_notes ?? '',
    copilot_prompt: specs.copilot_prompt ?? '',
    blocked_by: specs.blocked_by ?? [],
    test_evidence: specs.test_evidence ?? [],
  };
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
  // Keep separators as typed until blur, while passing normalized lists to the draft.
  const [blockedByInput, setBlockedByInput] = useState<string | null>(null);
  const [evidenceInput, setEvidenceInput] = useState<string | null>(null);
  const hasAdditional =
    values.blocked_by.length > 0 ||
    values.test_evidence.length > 0 ||
    Boolean(values.copilot_prompt);
  const [showAdditional, setShowAdditional] = useState(hasAdditional);

  useEffect(() => {
    if (hasAdditional) setShowAdditional(true);
  }, [hasAdditional]);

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
    <section className="rounded-card border border-border bg-surface-muted/20 p-3 sm:p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h4 className="text-xs font-semibold uppercase tracking-wide text-muted">Story specs</h4>
        {!loading && !readOnly && onSave && (
          <span className="rounded-full bg-surface px-2 py-1 text-[11px] text-muted">
            Save changes to the story
          </span>
        )}
      </div>
      {loading ? (
        <p className="text-sm text-muted">Loading specs…</p>
      ) : readOnly ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {values.acceptance_criteria && (
            <ReadOnlySpec label="Acceptance criteria" value={values.acceptance_criteria} />
          )}
          {values.test_notes && <ReadOnlySpec label="Test notes" value={values.test_notes} />}
          {values.blocked_by.length > 0 && (
            <ReadOnlySpec label="Blocked by" value={values.blocked_by.join(', ')} />
          )}
          {values.test_evidence.length > 0 && (
            <ReadOnlySpecLinks label="Test evidence" links={values.test_evidence} />
          )}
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
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <label className="block min-w-0 text-xs font-medium text-muted">
            Acceptance criteria
            <textarea
              id={`acceptance-criteria-${identifier}`}
              value={values.acceptance_criteria}
              onChange={(event) =>
                onChange?.({ ...values, acceptance_criteria: event.target.value })
              }
              placeholder="e.g. Given/When/Then…"
              rows={5}
              className="mt-1 min-h-28 w-full resize-y rounded border border-border bg-surface px-3 py-2 text-sm text-foreground placeholder:text-muted focus:border-primary focus:outline-none"
            />
          </label>
          <label className="block min-w-0 text-xs font-medium text-muted">
            Test notes
            <textarea
              id={`test-notes-${identifier}`}
              value={values.test_notes}
              onChange={(event) => onChange?.({ ...values, test_notes: event.target.value })}
              placeholder="Manual test steps, edge cases…"
              rows={5}
              className="mt-1 min-h-28 w-full resize-y rounded border border-border bg-surface px-3 py-2 text-sm text-foreground placeholder:text-muted focus:border-primary focus:outline-none"
            />
          </label>
          {!showAdditional ? (
            <div className="md:col-span-2">
              <Button variant="outline" size="sm" onClick={() => setShowAdditional(true)}>
                Add optional details
              </Button>
            </div>
          ) : (
            <>
              <label className="block min-w-0 text-xs font-medium text-muted md:col-span-2">
                Blocked by
                <Input
                  type="text"
                  id={`blocked-by-${identifier}`}
                  value={blockedByInput ?? values.blocked_by.join(', ')}
                  onFocus={(event) => setBlockedByInput(event.currentTarget.value)}
                  onBlur={() => setBlockedByInput(null)}
                  onChange={(event) => {
                    if (blockedByInput !== null) setBlockedByInput(event.target.value);
                    onChange?.({
                      ...values,
                      blocked_by: event.target.value
                        .split(',')
                        .map((s) => s.trim())
                        .filter(Boolean),
                    });
                  }}
                  placeholder="Comma-separated story IDs, e.g. COM-188, COM-186"
                  className="mt-1 w-full"
                />
              </label>
              <label className="block min-w-0 text-xs font-medium text-muted md:col-span-2">
                Test evidence
                <textarea
                  id={`test-evidence-${identifier}`}
                  value={evidenceInput ?? values.test_evidence.join(', ')}
                  onFocus={(event) => setEvidenceInput(event.currentTarget.value)}
                  onBlur={() => setEvidenceInput(null)}
                  onChange={(event) => {
                    if (evidenceInput !== null) setEvidenceInput(event.target.value);
                    onChange?.({
                      ...values,
                      test_evidence: event.target.value
                        .split(/[,\n]/)
                        .map((s) => s.trim())
                        .filter(Boolean),
                    });
                  }}
                  placeholder="Comma or newline-separated links to CI runs / artifacts / screenshots"
                  rows={3}
                  className="mt-1 min-h-20 w-full resize-y rounded border border-border bg-surface px-3 py-2 text-sm text-foreground placeholder:text-muted focus:border-primary focus:outline-none"
                ></textarea>
              </label>
              <div className="min-w-0 md:col-span-2">
                <label className="block text-xs font-medium text-muted">
                  Copilot prompt
                  <textarea
                    id={`copilot-prompt-${identifier}`}
                    value={values.copilot_prompt}
                    onChange={(event) =>
                      onChange?.({ ...values, copilot_prompt: event.target.value })
                    }
                    placeholder="Optional Copilot prompt a user can run to implement this story…"
                    rows={3}
                    className="mt-1 w-full rounded border border-border bg-surface px-3 py-2 text-sm text-foreground placeholder:text-muted focus:border-primary focus:outline-none"
                  />
                </label>
                {copyButton}
              </div>
              <div className="flex justify-end md:col-span-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowAdditional(false)}
                  className="w-full sm:w-auto"
                >
                  Hide optional details
                </Button>
              </div>
            </>
          )}
          <div className="flex justify-end md:col-span-2">
            <Button
              variant="primary"
              size="sm"
              className="w-full sm:w-auto"
              onClick={onSave}
              disabled={saving || !onSave}
            >
              {saving ? 'Saving…' : 'Save specs'}
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}

function ReadOnlySpec({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 rounded border border-border bg-surface p-3">
      <p className="text-xs font-medium text-muted">{label}</p>
      <p className="mt-1 whitespace-pre-wrap break-words text-sm text-foreground">
        {value || 'Not provided.'}
      </p>
    </div>
  );
}

function ReadOnlySpecLinks({ label, links }: { label: string; links: string[] }) {
  if (links.length === 0) return null;

  return (
    <div className="min-w-0 rounded border border-border bg-surface p-3">
      <p className="text-xs font-medium text-muted">{label}</p>
      <ul className="mt-1 space-y-1 text-sm text-foreground">
        {links.map((link) => (
          <li key={link}>
            <EvidenceLink link={link} />
          </li>
        ))}
      </ul>
    </div>
  );
}

function EvidenceLink({ link }: { link: string }) {
  return /^https?:\/\//i.test(link) ? (
    <a
      href={link}
      target="_blank"
      rel="noopener noreferrer"
      className="text-primary underline break-all"
    >
      {link}
    </a>
  ) : (
    <span className="break-words">{link}</span>
  );
}

// TODO(a11y-contrast, COM-2141): WCAG AA contrast / colour-only audit of
// StorySpecs.tsx (audit 2026-12-18). Contrast failures:
// - `border-border` #e2e8f0 on `bg-surface-muted/20` (~#f9fafc) = ~1.17:1 and
//   on `bg-surface` #ffffff = 1.23:1 (< 3:1 UI boundary) for the section,
//   inputs and textareas.
// Passing: text-muted #64748b on `bg-surface-muted/20` 4.56:1 (marginal pass),
// text-muted on bg-surface 4.76:1, placeholder:text-muted on bg-surface 4.76:1,
// text-primary links on surface 5.36:1, text-foreground 17.85:1.
// Colour-only signalling: none found — labels and read-only values are text;
// no status colour is the sole signal.
