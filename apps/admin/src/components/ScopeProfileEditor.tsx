import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { createProfile, updateProfile, type ScopeProfile } from '../lib/oracle';
import { profileLabel } from '../lib/profileLabels';
import { Button, ClearableInput, ErrorNote } from './ui';

interface ScopeProfileEditorProps {
  profile: ScopeProfile | null;
  onClose: () => void;
  onSaved: (profile: ScopeProfile) => void | Promise<void>;
}

const INTENT_FIELDS = [
  { key: 'product', label: 'What the product is', placeholder: 'e.g. A scheduling platform' },
  { key: 'audience', label: 'Audience', placeholder: 'e.g. Operations teams' },
  { key: 'goals', label: 'Goals' },
  { key: 'outcomes', label: 'Outcomes' },
] as const;
const EMPTY_INTENT = { product: '', audience: '', goals: [], outcomes: [] };
const KNOWN_FIELDS = new Set([
  'name',
  'label',
  'scope_text',
  'in_scope',
  'out_of_scope',
  'business_intent',
  ...INTENT_FIELDS.map(({ key }) => `business_intent.${key}`),
]);

function parseList(raw: string): string[] {
  return raw
    .split(/[\n,]/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function joinList(list: string[]): string {
  return list.join('\n');
}

function extractErrors(err: unknown): {
  fieldErrors: Record<string, string[]>;
  formError: string;
} {
  const candidate = err as { message?: unknown; errors?: unknown; field?: unknown } | null;
  const message =
    typeof candidate?.message === 'string' && candidate.message
      ? candidate.message
      : 'Failed to save the scope profile.';
  const rawErrors =
    Array.isArray(candidate?.errors) && candidate.errors.length
      ? candidate.errors
      : [{ field: candidate?.field, message }];
  const fieldErrors: Record<string, string[]> = {};
  const formMessages: string[] = [];

  for (const entry of rawErrors) {
    if (!entry || typeof entry !== 'object') continue;
    const { field, message: fieldMessage } = entry as { field?: unknown; message?: unknown };
    if (typeof field !== 'string' || typeof fieldMessage !== 'string') continue;
    if (KNOWN_FIELDS.has(field)) {
      fieldErrors[field] = [...(fieldErrors[field] ?? []), fieldMessage];
    } else {
      formMessages.push(fieldMessage);
    }
  }

  const mapped = Object.keys(fieldErrors).length > 0;
  const formError = formMessages.length > 0 ? formMessages.join('; ') : mapped ? '' : message;
  return { fieldErrors, formError };
}

export default function ScopeProfileEditor({ profile, onClose, onSaved }: ScopeProfileEditorProps) {
  const isEdit = profile !== null;
  const [name, setName] = useState(profile?.name ?? '');
  const [label, setLabel] = useState(profile?.label ?? '');
  const [scopeText, setScopeText] = useState(profile?.scope_text ?? '');
  const [inScopeText, setInScopeText] = useState(joinList(profile?.in_scope ?? []));
  const [outOfScopeText, setOutOfScopeText] = useState(joinList(profile?.out_of_scope ?? []));
  const businessIntent = profile?.business_intent ?? EMPTY_INTENT;
  const [intent, setIntent] = useState(() => ({
    product: businessIntent.product,
    audience: businessIntent.audience,
    goals: joinList(businessIntent.goals),
    outcomes: joinList(businessIntent.outcomes),
  }));
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !saving) {
        onClose();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onClose, saving]);

  const clearFieldError = (field: string) => {
    setFieldErrors((current) => {
      const intentField = field.startsWith('business_intent.');
      if (!(field in current) && !(intentField && current.business_intent)) return current;
      const next = { ...current };
      delete next[field];
      if (intentField) delete next.business_intent;
      return next;
    });
  };

  const draft = {
    name: name.trim(),
    label: label.trim(),
    scope_text: scopeText.trim(),
    in_scope: parseList(inScopeText),
    out_of_scope: parseList(outOfScopeText),
    business_intent: {
      product: intent.product.trim(),
      audience: intent.audience.trim(),
      goals: parseList(intent.goals),
      outcomes: parseList(intent.outcomes),
    },
  };
  const unchanged =
    isEdit &&
    profile !== null &&
    draft.label === profile.label.trim() &&
    draft.scope_text === profile.scope_text.trim() &&
    draft.in_scope.join('\n') === profile.in_scope.join('\n') &&
    draft.out_of_scope.join('\n') === profile.out_of_scope.join('\n') &&
    draft.business_intent.product === businessIntent.product.trim() &&
    draft.business_intent.audience === businessIntent.audience.trim() &&
    joinList(draft.business_intent.goals) === joinList(businessIntent.goals) &&
    joinList(draft.business_intent.outcomes) === joinList(businessIntent.outcomes);

  const submit = async () => {
    if (saving) return;
    if (!isEdit && !draft.name) {
      setFieldErrors({ name: ['Profile name is required.'] });
      setFormError('');
      return;
    }
    if (unchanged) return;
    if (!draft.scope_text) {
      setFieldErrors({ scope_text: ['Scope description cannot be empty.'] });
      setFormError('');
      return;
    }

    setSaving(true);
    setFieldErrors({});
    setFormError('');
    try {
      const { name: profileName, ...fields } = draft;
      const saved = profile
        ? await updateProfile(profile.name, fields)
        : await createProfile({ name: profileName, ...fields });
      await onSaved(saved);
    } catch (err) {
      const next = extractErrors(err);
      setFieldErrors(next.fieldErrors);
      setFormError(next.formError);
    } finally {
      setSaving(false);
    }
  };

  const saveDisabled = saving || (!isEdit && !draft.name) || unchanged;
  const title = profile ? `Edit ${profileLabel(profile.name, [profile])}` : 'New scope profile';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(event) => {
        if (event.target === event.currentTarget && !saving) {
          onClose();
        }
      }}
    >
      <div className="max-h-full w-full max-w-2xl overflow-y-auto rounded-card border border-border bg-surface p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="break-words text-lg font-semibold">{title}</h2>
            <p className="mt-1 break-words text-sm text-muted">
              {isEdit
                ? 'Update this scope profile. Activation stays manual.'
                : 'Create a named scope profile. The name cannot be changed later.'}
            </p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            aria-label="Close scope profile editor"
            onClick={onClose}
            disabled={saving}
          >
            <X aria-hidden className="h-5 w-5" />
          </Button>
        </div>

        {formError && (
          <div className="mt-4">
            <ErrorNote>
              <span className="break-words">{formError}</span>
            </ErrorNote>
          </div>
        )}

        <div className="mt-4 space-y-4">
          {!isEdit && (
            <label className="block">
              <span className="text-sm font-medium">Profile name</span>
              <ClearableInput
                value={name}
                onChange={(value) => {
                  setName(value);
                  clearFieldError('name');
                }}
                placeholder="e.g. q4-plan"
                aria-label="Profile name"
                aria-invalid={Boolean(fieldErrors.name)}
                aria-describedby={fieldErrors.name ? 'scope-profile-name-error' : undefined}
                disabled={saving}
                className="mt-1"
              />
              <span className="text-xs text-muted">
                Lowercase letters, digits, hyphens or underscores.
              </span>
              {fieldErrors.name && (
                <p
                  id="scope-profile-name-error"
                  role="alert"
                  className="mt-1 break-words text-sm text-danger"
                >
                  {fieldErrors.name.join(' ')}
                </p>
              )}
            </label>
          )}

          <label className="block">
            <span className="text-sm font-medium">Label</span>
            <ClearableInput
              value={label}
              onChange={(value) => {
                setLabel(value);
                clearFieldError('label');
              }}
              placeholder="Display name"
              aria-label="Profile label"
              aria-invalid={Boolean(fieldErrors.label)}
              aria-describedby={fieldErrors.label ? 'scope-profile-label-error' : undefined}
              disabled={saving}
              className="mt-1"
            />
            {fieldErrors.label && (
              <p
                id="scope-profile-label-error"
                role="alert"
                className="mt-1 break-words text-sm text-danger"
              >
                {fieldErrors.label.join(' ')}
              </p>
            )}
          </label>

          <label className="block">
            <span className="text-sm font-medium">Scope description</span>
            <textarea
              rows={4}
              value={scopeText}
              onChange={(event) => {
                setScopeText(event.target.value);
                clearFieldError('scope_text');
              }}
              aria-label="Scope description"
              aria-invalid={Boolean(fieldErrors.scope_text)}
              aria-describedby={
                fieldErrors.scope_text ? 'scope-profile-scope-text-error' : undefined
              }
              disabled={saving}
              className="mt-1 w-full rounded border border-border bg-surface px-3 py-2 font-mono text-sm text-foreground focus:border-primary focus:outline-none disabled:opacity-60"
            />
            {fieldErrors.scope_text && (
              <p
                id="scope-profile-scope-text-error"
                role="alert"
                className="mt-1 break-words text-sm text-danger"
              >
                {fieldErrors.scope_text.join(' ')}
              </p>
            )}
          </label>

          <fieldset className="min-w-0 space-y-2" disabled={saving}>
            <legend className="text-sm font-semibold">Business intent</legend>
            <p className="text-sm text-muted">
              Business context used by the Oracle to derive per-profile focus areas.
            </p>
            {fieldErrors.business_intent && (
              <p role="alert" className="break-words text-sm text-danger">
                {fieldErrors.business_intent.join(' ')}
              </p>
            )}
            <div className="grid gap-4 md:grid-cols-2">
              {INTENT_FIELDS.map((field) => {
                const { key, label } = field;
                const errorKey = `business_intent.${key}`;
                const errors = fieldErrors[errorKey];
                const id = `scope-profile-business-intent-${key}`;
                const isList = !('placeholder' in field);
                const onChange = (value: string) => {
                  setIntent((current) => ({ ...current, [key]: value }));
                  clearFieldError(errorKey);
                };
                const control = {
                  id,
                  value: intent[key],
                  'aria-label': `Business intent ${key}`,
                  'aria-invalid': Boolean(errors),
                  'aria-describedby':
                    [isList && `${id}-help`, errors && `${id}-error`].filter(Boolean).join(' ') ||
                    undefined,
                };

                return (
                  <div key={key} className="min-w-0">
                    <label htmlFor={id} className="block text-sm font-medium">
                      {label}
                    </label>
                    {'placeholder' in field ? (
                      <ClearableInput
                        {...control}
                        onChange={onChange}
                        placeholder={field.placeholder}
                        disabled={saving}
                        className="mt-1"
                      />
                    ) : (
                      <>
                        <textarea
                          {...control}
                          rows={3}
                          onChange={(event) => onChange(event.target.value)}
                          className="mt-1 w-full rounded border border-border bg-surface px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none disabled:opacity-60"
                        />
                        <span id={`${id}-help`} className="text-xs text-muted">
                          one per line
                        </span>
                      </>
                    )}
                    {errors && (
                      <p
                        id={`${id}-error`}
                        role="alert"
                        className="mt-1 break-words text-sm text-danger"
                      >
                        {errors.join(' ')}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </fieldset>

          <div className="grid gap-4 md:grid-cols-2">
            <label className="block min-w-0">
              <span className="text-sm font-medium">In scope</span>
              <textarea
                rows={4}
                value={inScopeText}
                onChange={(event) => {
                  setInScopeText(event.target.value);
                  clearFieldError('in_scope');
                }}
                aria-label="In scope"
                aria-invalid={Boolean(fieldErrors.in_scope)}
                aria-describedby={fieldErrors.in_scope ? 'scope-profile-in-scope-error' : undefined}
                disabled={saving}
                className="mt-1 w-full rounded border border-border bg-surface px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none disabled:opacity-60"
              />
              <span className="text-xs text-muted">one per line</span>
              {fieldErrors.in_scope && (
                <p
                  id="scope-profile-in-scope-error"
                  role="alert"
                  className="mt-1 break-words text-sm text-danger"
                >
                  {fieldErrors.in_scope.join(' ')}
                </p>
              )}
            </label>

            <label className="block min-w-0">
              <span className="text-sm font-medium">Out of scope</span>
              <textarea
                rows={4}
                value={outOfScopeText}
                onChange={(event) => {
                  setOutOfScopeText(event.target.value);
                  clearFieldError('out_of_scope');
                }}
                aria-label="Out of scope"
                aria-invalid={Boolean(fieldErrors.out_of_scope)}
                aria-describedby={
                  fieldErrors.out_of_scope ? 'scope-profile-out-of-scope-error' : undefined
                }
                disabled={saving}
                className="mt-1 w-full rounded border border-border bg-surface px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none disabled:opacity-60"
              />
              <span className="text-xs text-muted">one per line — must not overlap in scope</span>
              {fieldErrors.out_of_scope && (
                <p
                  id="scope-profile-out-of-scope-error"
                  role="alert"
                  className="mt-1 break-words text-sm text-danger"
                >
                  {fieldErrors.out_of_scope.join(' ')}
                </p>
              )}
            </label>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-end">
          <Button
            variant="outline"
            onClick={onClose}
            disabled={saving}
            className="w-full sm:w-auto"
          >
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={() => void submit()}
            disabled={saveDisabled}
            className="w-full sm:w-auto"
          >
            {saving ? 'Saving…' : isEdit ? 'Save changes' : 'Create profile'}
          </Button>
        </div>
      </div>
    </div>
  );
}
