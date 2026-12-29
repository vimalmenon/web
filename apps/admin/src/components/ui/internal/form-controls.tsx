import { X } from 'lucide-react';
import type * as React from 'react';
import { forwardRef, useId } from 'react';
import { DatePicker } from '../date-picker';
import {
  Select as RadixSelect,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../select';

const FIELD_CLASSES =
  'min-h-11 rounded border border-border bg-surface px-3 py-2 text-sm text-foreground placeholder:text-placeholder focus:border-primary focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-60 aria-[invalid=true]:border-danger';

/** Standard text-entry control shared by admin forms. */
export const Input = forwardRef<HTMLInputElement, React.ComponentPropsWithoutRef<'input'>>(
  function Input({ className = '', type = 'text', ...props }, ref) {
    return <input {...props} ref={ref} type={type} className={`${FIELD_CLASSES} ${className}`} />;
  }
);

export function DateInput(props: Omit<React.ComponentPropsWithoutRef<'input'>, 'type'>) {
  // Use react-day-picker in a Popover; no native date input fallback is rendered.
  return (
    <DatePicker
      id={props.id}
      value={String(props.value ?? '')}
      min={props.min === undefined ? undefined : String(props.min)}
      max={props.max === undefined ? undefined : String(props.max)}
      disabled={props.disabled}
      className={props.className}
      placeholder={props.placeholder}
      aria-label={props['aria-label']}
      aria-labelledby={props['aria-labelledby']}
      aria-describedby={props['aria-describedby']}
      aria-invalid={Boolean(props['aria-invalid'] && props['aria-invalid'] !== 'false')}
      aria-busy={props['aria-busy'] === true || props['aria-busy'] === 'true'}
      onChange={(value) => {
        const field = { value, name: props.name ?? '' };
        props.onChange?.({
          target: field,
          currentTarget: field,
          type: 'change',
        } as React.ChangeEvent<HTMLInputElement>);
      }}
    />
  );
}

/** A text input with a built-in ✕ button that clears the value. */
export function ClearableInput({
  value,
  onChange,
  placeholder,
  className = '',
  wrapperClassName = '',
  leadingIcon,
  id,
  inputRef,
  'aria-label': ariaLabel,
  'aria-describedby': ariaDescribedBy,
  'aria-invalid': ariaInvalid,
  'aria-keyshortcuts': ariaKeyShortcuts,
  onKeyDown,
  disabled,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  wrapperClassName?: string;
  leadingIcon?: React.ReactNode;
  id?: string;
  inputRef?: React.Ref<HTMLInputElement>;
  'aria-label'?: string;
  'aria-describedby'?: string;
  'aria-invalid'?: boolean;
  'aria-keyshortcuts'?: string;
  onKeyDown?: (e: React.KeyboardEvent<HTMLInputElement>) => void;
  disabled?: boolean;
}) {
  return (
    <div className={`relative min-w-0 flex-1 ${wrapperClassName}`}>
      {leadingIcon && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
        >
          {leadingIcon}
        </span>
      )}
      <Input
        id={id}
        ref={inputRef}
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={onKeyDown}
        placeholder={placeholder}
        aria-label={ariaLabel}
        aria-describedby={ariaDescribedBy}
        aria-invalid={ariaInvalid}
        aria-keyshortcuts={ariaKeyShortcuts}
        disabled={disabled}
        className={`w-full pr-12 ${leadingIcon ? 'pl-10' : ''} ${className}`}
      />
      {value !== '' && !disabled && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label={`Clear ${ariaLabel ?? 'input'}`}
          className="absolute right-0 top-1/2 grid min-h-11 min-w-11 -translate-y-1/2 place-items-center rounded-full text-muted transition-colors hover:bg-surface-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <X aria-hidden className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}

const EMPTY_OPTION_VALUE = '__admin_select_empty__';

export function Select({
  id,
  disabled,
  value,
  onChange,
  options,
  className,
  contentClassName,
  viewportClassName,
  label,
  error,
  placeholder,
  'aria-label': ariaLabel,
  'aria-busy': ariaBusy,
  'aria-describedby': ariaDescribedBy,
  'aria-invalid': ariaInvalid,
  'aria-labelledby': ariaLabelledBy,
}: {
  id?: string;
  disabled?: boolean;
  value: string;
  onChange: (value: string) => void;
  options: readonly (string | { value: string; label: string })[];
  className?: string;
  contentClassName?: string;
  viewportClassName?: string;
  label?: string;
  error?: string;
  placeholder?: string;
  'aria-label'?: string;
  'aria-busy'?: boolean;
  'aria-describedby'?: string;
  'aria-invalid'?: boolean;
  'aria-labelledby'?: string;
}) {
  const generatedId = useId();
  const selectId = id ?? generatedId;
  const errorId = `${selectId}-error`;
  const normalizedOptions = options.map((option) =>
    typeof option === 'string' ? { value: option, label: option } : option
  );
  const mappedValue =
    value === '' && normalizedOptions.some((option) => option.value === '')
      ? EMPTY_OPTION_VALUE
      : value;
  const select = (
    <RadixSelect
      value={mappedValue}
      onValueChange={(next) => onChange(next === EMPTY_OPTION_VALUE ? '' : next)}
      disabled={disabled}
    >
      <SelectTrigger
        id={selectId}
        className={className}
        aria-label={ariaLabel}
        aria-busy={ariaBusy}
        aria-describedby={
          error ? [ariaDescribedBy, errorId].filter(Boolean).join(' ') : ariaDescribedBy
        }
        aria-invalid={ariaInvalid || error ? true : undefined}
        aria-labelledby={ariaLabelledBy}
      >
        <SelectValue placeholder={placeholder ?? 'Select an option'} />
      </SelectTrigger>
      <SelectContent className={contentClassName} viewportClassName={viewportClassName}>
        {normalizedOptions.map((option) => (
          <SelectItem
            key={option.value}
            value={option.value === '' ? EMPTY_OPTION_VALUE : option.value}
          >
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </RadixSelect>
  );

  if (!label && !error) return select;

  return (
    <div className="min-w-0">
      {label && ariaLabel === undefined && ariaLabelledBy === undefined && (
        <label htmlFor={selectId} className="mb-1 block text-sm font-medium text-muted">
          {label}
        </label>
      )}
      {select}
      {error && (
        <p id={errorId} role="alert" className="mt-1 text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

// WCAG AA contrast verified (COM-4035): palette tokens and solid tone borders meet AA (normal text >= 4.5:1; UI boundaries >= 3:1).
