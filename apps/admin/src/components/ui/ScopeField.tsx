import { useId } from 'react';
import type * as React from 'react';
import { Input } from './internal/form-controls';

const TEXTAREA_CLASSES =
  'min-h-11 w-full rounded border border-border bg-surface px-3 py-2 text-sm text-foreground placeholder:text-muted focus:border-primary focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-60 aria-[invalid=true]:border-danger';

export interface ScopeFieldProps {
  id?: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  optional?: boolean;
  error?: string | null;
  helperText?: string | null;
  /** Alias for helperText. */
  helper?: string | null;
  placeholder?: string;
  name?: string;
  disabled?: boolean;
  multiline?: boolean;
  rows?: number;
  className?: string;
  onBlur?: React.FocusEventHandler<HTMLInputElement | HTMLTextAreaElement>;
}

/**
 * Shared scope input with a semantic label, optional/required flag, helper
 * text and accessible error messaging.
 *
 * The control is full-width with a 44px (`min-h-11`) touch target and uses no
 * fixed pixel widths. `label` and control are associated via `htmlFor`/`id`.
 */
export function ScopeField({
  id,
  label,
  value,
  onChange,
  required = false,
  optional = false,
  error,
  helperText,
  helper,
  placeholder,
  name,
  disabled = false,
  multiline = false,
  rows = 3,
  className = '',
  onBlur,
}: ScopeFieldProps) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;
  const helpText = helperText ?? helper ?? '';
  const hasError = Boolean(error && error.trim());
  const helperId = helpText ? `${fieldId}-helper` : undefined;
  const errorId = hasError ? `${fieldId}-error` : undefined;
  const describedBy = [helperId, errorId].filter(Boolean).join(' ') || undefined;
  const flag = required ? '(required)' : optional ? '(optional)' : null;

  return (
    <div className={`min-w-0 ${className}`.trim()}>
      <div className="flex min-w-0 flex-wrap items-baseline gap-x-2">
        <label htmlFor={fieldId} className="text-sm font-medium text-foreground">
          {label}
        </label>
        {flag ? <span className="text-xs text-muted">{flag}</span> : null}
      </div>
      {multiline ? (
        <textarea
          id={fieldId}
          name={name}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          rows={rows}
          required={required}
          disabled={disabled}
          aria-invalid={hasError || undefined}
          aria-describedby={describedBy}
          onBlur={onBlur as React.FocusEventHandler<HTMLTextAreaElement>}
          className={`${TEXTAREA_CLASSES} mt-1 min-h-11 w-full`}
        />
      ) : (
        <Input
          id={fieldId}
          name={name}
          type="text"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          required={required}
          disabled={disabled}
          aria-invalid={hasError || undefined}
          aria-describedby={describedBy}
          onBlur={onBlur as React.FocusEventHandler<HTMLInputElement>}
          className="mt-1 min-h-11 w-full"
        />
      )}
      {helperId ? (
        <p id={helperId} className="mt-1 break-words text-xs text-muted">
          {helpText}
        </p>
      ) : null}
      {errorId ? (
        <p id={errorId} role="alert" className="mt-1 break-words text-sm text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
