import { X } from 'lucide-react';

/** Use `id` with a native label or `aria-labelledby` to reference existing label text. */
export function Textarea({
  id,
  value,
  onChange,
  placeholder,
  className = '',
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
}: {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  'aria-label'?: string;
  'aria-labelledby'?: string;
}) {
  return (
    <div className="relative min-w-0 flex-1">
      <textarea
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
        rows={3}
        className={`w-full rounded-card border border-border bg-surface pr-8 text-foreground placeholder:text-muted focus:border-primary focus:outline-none ${className}`}
      />
      {value !== '' && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Clear input"
          className="absolute right-2 top-2 rounded-full p-2 text-muted transition-colors hover:bg-surface-muted hover:text-foreground"
        >
          <X aria-hidden className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}
