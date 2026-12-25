import { ClearableInput } from './ui';
import { INTENT_FIELDS } from './scopeProfileEditorHelpers';

export function ScopeProfileFormFields({
  isEdit,
  name,
  label,
  scopeText,
  inScopeText,
  outOfScopeText,
  intent,
  fieldErrors,
  saving,
  setName,
  setLabel,
  setScopeText,
  setInScopeText,
  setOutOfScopeText,
  setIntent,
  clearFieldError,
}: {
  isEdit: boolean;
  name: string;
  label: string;
  scopeText: string;
  inScopeText: string;
  outOfScopeText: string;
  intent: { product: string; audience: string; goals: string; outcomes: string };
  fieldErrors: Record<string, string[]>;
  saving: boolean;
  setName: (value: string) => void;
  setLabel: (value: string) => void;
  setScopeText: (value: string) => void;
  setInScopeText: (value: string) => void;
  setOutOfScopeText: (value: string) => void;
  setIntent: (
    updater: (current: { product: string; audience: string; goals: string; outcomes: string }) => {
      product: string;
      audience: string;
      goals: string;
      outcomes: string;
    }
  ) => void;
  clearFieldError: (field: string) => void;
}) {
  return (
    <div className="space-y-4">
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
          aria-describedby={fieldErrors.scope_text ? 'scope-profile-scope-text-error' : undefined}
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
  );
}
