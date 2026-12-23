import { CalendarDays } from 'lucide-react';
import { useId, useState } from 'react';
import type { Matcher } from 'react-day-picker';
import { cn } from '../../lib/utils';
import { Calendar } from './index';
import { Popover, PopoverContent, PopoverTrigger } from './popover';

export type DatePickerProps = {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  min?: string;
  max?: string;
  disabled?: boolean;
  placeholder?: string;
  className?: string;
  label?: string;
  error?: string;
  'aria-label'?: string;
  'aria-busy'?: boolean;
  'aria-describedby'?: string;
  'aria-invalid'?: boolean;
  'aria-labelledby'?: string;
  disabledDates?: readonly (Date | string)[] | ((date: Date) => boolean);
};

function toIso(date: Date) {
  const year = String(date.getFullYear()).padStart(4, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function fromIso(value?: string) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
  const date = new Date(`${value}T00:00:00`);
  return !Number.isNaN(date.getTime()) && toIso(date) === value ? date : undefined;
}

export function DatePicker({
  id,
  value,
  onChange,
  min,
  max,
  disabled,
  placeholder = 'Pick a date',
  className,
  label,
  error,
  'aria-label': ariaLabel,
  'aria-busy': ariaBusy,
  'aria-describedby': ariaDescribedBy,
  'aria-invalid': ariaInvalid,
  'aria-labelledby': ariaLabelledBy,
  disabledDates,
}: DatePickerProps) {
  const fallbackId = useId();
  const triggerId = id ?? fallbackId;
  const errorId = error ? `${triggerId}-error` : undefined;
  const describedBy = [ariaDescribedBy, errorId].filter(Boolean).join(' ') || undefined;
  const [open, setOpen] = useState(false);
  const selected = fromIso(value);
  const minDate = fromIso(min);
  const maxDate = fromIso(max);
  const disabledMatchers: Matcher[] = [];

  if (minDate) disabledMatchers.push({ before: minDate });
  if (maxDate) disabledMatchers.push({ after: maxDate });
  if (typeof disabledDates === 'function') {
    disabledMatchers.push(disabledDates);
  } else {
    for (const value of disabledDates ?? []) {
      const date = typeof value === 'string' ? fromIso(value) : value;
      if (date) disabledMatchers.push(date);
    }
  }

  function choose(iso: string) {
    onChange(iso);
    setOpen(false);
  }

  const picker = (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          id={triggerId}
          disabled={disabled}
          aria-label={ariaLabel}
          aria-labelledby={ariaLabelledBy}
          aria-describedby={describedBy}
          aria-invalid={ariaInvalid || error ? true : undefined}
          aria-busy={ariaBusy}
          className={`focus-visible:outline ${cn(
            'flex min-h-11 w-full min-w-0 items-center justify-between gap-2 rounded border border-border bg-surface px-3 py-2 text-left text-sm text-foreground transition-colors focus:border-primary focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-60 aria-[invalid=true]:border-danger sm:w-auto sm:max-w-xs',
            className
          )}`}
          onKeyDown={(event) => {
            if (event.key === 'ArrowDown') {
              event.preventDefault();
              setOpen(true);
            }
          }}
        >
          <span className={cn('min-w-0 truncate', !selected && 'text-muted')}>
            {selected
              ? selected.toLocaleDateString(undefined, {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                })
              : placeholder}
          </span>
          <CalendarDays aria-hidden="true" className="h-4 w-4 shrink-0 text-muted" />
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        aria-label="Choose a date"
        className="w-auto max-w-[calc(100vw-2rem)] p-0"
      >
        <Calendar
          mode="single"
          autoFocus
          selected={selected}
          defaultMonth={selected ?? minDate}
          startMonth={minDate}
          endMonth={maxDate}
          disabled={disabledMatchers.length ? disabledMatchers : undefined}
          onSelect={(date) => {
            if (date) choose(toIso(date));
          }}
          showOutsideDays
        />
        <div className="flex justify-end border-t border-border p-2">
          <button
            type="button"
            className="min-h-11 rounded px-3 text-sm text-muted hover:bg-surface-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            onClick={() => choose('')}
          >
            Clear
          </button>
        </div>
      </PopoverContent>
    </Popover>
  );

  return label || error ? (
    <div className="min-w-0">
      {label && !ariaLabel && !ariaLabelledBy && (
        <label htmlFor={triggerId} className="mb-1 block text-sm font-medium text-muted">
          {label}
        </label>
      )}
      {picker}
      {error && (
        <p id={errorId} role="alert" className="mt-1 text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  ) : (
    picker
  );
}
