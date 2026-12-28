import { X } from 'lucide-react';
import type * as React from 'react';
import { cn } from '../../lib/utils';

/**
 * shadcn/ui Textarea primitive.
 *
 * Mirrors the shadcn/ui Textarea component (native `<textarea>`, `data-slot`
 * marker, `cn` class merging, spread native props) using this repo's design
 * tokens. Use this when you want native `onChange(event)` semantics.
 */
export function TextareaPrimitive({ className, ...props }: React.ComponentProps<'textarea'>) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        'min-h-20 w-full rounded-card border border-border bg-surface text-foreground placeholder:text-placeholder focus:border-primary focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-60 aria-[invalid=true]:border-danger',
        className
      )}
      {...props}
    />
  );
}

export type TextareaProps = Omit<
  React.ComponentProps<'textarea'>,
  'value' | 'onChange' | 'rows' | 'className'
> & {
  value: string;
  onChange: (value: string) => void;
  rows?: number;
  className?: string;
};

/**
 * Backwards-compatible admin Textarea built on the shadcn/ui `TextareaPrimitive`.
 *
 * Legacy props API stays compatible: `value` plus `onChange(value: string)`,
 * `id`, `placeholder`, `className`, `aria-label`, `aria-labelledby`, default
 * `rows={3}` and the built-in 44px clear button. Other native textarea props
 * (disabled, aria-describedby, name, maxLength, onKeyDown, ...) are forwarded
 * to the shadcn primitive.
 *
 * Migration note: callers that need the raw shadcn event API can import
 * `TextareaPrimitive` (also re-exported from the ui barrel) and handle
 * `onChange(event)` directly; existing callers can migrate by switching
 * `onChange={(value) => ...}` to `TextareaPrimitive` with
 * `onChange={(event) => ...(event.target.value)}`.
 */
export function Textarea({
  id,
  value,
  onChange,
  placeholder,
  className = '',
  rows = 3,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  ...props
}: TextareaProps) {
  return (
    <div className="relative min-w-0 flex-1">
      <TextareaPrimitive
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
        rows={rows}
        className={cn(className, 'pr-12')}
        {...props}
      />
      {value !== '' && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Clear input"
          className="absolute right-0 top-0 grid min-h-11 min-w-11 place-items-center rounded-full p-0 text-muted transition-colors hover:bg-surface-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <X aria-hidden className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}
