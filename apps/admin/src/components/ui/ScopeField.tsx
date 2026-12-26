import { useId } from 'react';
import type * as React from 'react';
import { Input } from './internal/form-controls';

export interface ScopeFieldProps extends React.ComponentPropsWithoutRef<'input'> {
  /** The visible label text associated with the input via htmlFor. */
  label: string;
  /** Optional helper text shown beneath the input. */
  hint?: string;
  /** Error message shown beneath the input; marks the input aria-invalid. */
  error?: string;
}

/**
 * A generic, composable labeled text input for entering a free-form "scope"
 * string. Reuses the shared `Input` primitive and defaults to optional (no
 * `required` attribute) with a visible "optional" marker.
 */
export function ScopeField({
  label,
  hint,
  error,
  required = false,
  className = '',
  id,
  'aria-describedby': ariaDescribedBy,
  ...rest
}: ScopeFieldProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const hintId = `${inputId}-hint`;
  const errorId = `${inputId}-error`;
  const describedBy =
    [ariaDescribedBy, hint && !error ? hintId : undefined, error ? errorId : undefined]
      .filter(Boolean)
      .join(' ') || undefined;

  return (
    <div className={`min-w-0 ${className}`}>
      <label htmlFor={inputId} className="mb-1 block text-sm font-medium text-foreground">
        {label}
        {!required && (
          <span className="ml-1 text-sm font-normal text-muted">
            <span aria-hidden="true">*</span> optional
          </span>
        )}
      </label>
      <Input
        id={inputId}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className="w-full max-w-full"
        {...rest}
      />
      {hint && !error && (
        <p id={hintId} className="mt-1 text-xs text-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="mt-1 text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
