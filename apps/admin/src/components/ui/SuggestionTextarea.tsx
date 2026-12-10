import { useEffect, useRef, useState } from 'react';

export function SuggestionTextarea({
  value,
  onChange,
  suggest,
  placeholder,
  debounceMs = 300,
  maxSuggestions = 5,
  minChars = 2,
  className = '',
  'aria-label': ariaLabel,
}: {
  value: string;
  onChange: (value: string) => void;
  suggest: (text: string) => Promise<string[]>;
  placeholder?: string;
  debounceMs?: number;
  maxSuggestions?: number;
  minChars?: number;
  className?: string;
  'aria-label'?: string;
}) {
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const requestToken = useRef(0);

  useEffect(() => {
    const token = ++requestToken.current;
    const text = value.trim();

    setSuggestions([]);
    setLoading(false);

    if (text.length < minChars) return;

    const timer = window.setTimeout(() => {
      setLoading(true);
      void suggest(value)
        .then((result) => {
          if (requestToken.current === token) {
            setSuggestions(result.slice(0, maxSuggestions));
          }
        })
        .catch(() => {
          if (requestToken.current === token) setSuggestions([]);
        })
        .finally(() => {
          if (requestToken.current === token) setLoading(false);
        });
    }, debounceMs);

    return () => window.clearTimeout(timer);
  }, [value, suggest, debounceMs, maxSuggestions, minChars]);

  return (
    <div className="relative min-w-0 flex-1">
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={ariaLabel}
        aria-autocomplete="list"
        rows={3}
        className={`w-full rounded-card border border-border bg-surface text-foreground placeholder:text-muted focus:border-primary focus:outline-none ${className}`}
      />
      {loading && (
        <span className="absolute bottom-2 right-2 text-sm text-muted" aria-live="polite">
          …
        </span>
      )}
      {suggestions.length > 0 && (
        <div
          role="listbox"
          className="absolute left-0 right-0 z-10 mt-1 overflow-hidden rounded-card border border-border bg-surface shadow-lg"
        >
          {suggestions.map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              role="option"
              onClick={() => {
                onChange(suggestion);
                setSuggestions([]);
              }}
              className="block w-full px-3 py-2 text-left text-sm text-foreground hover:bg-surface-muted"
            >
              {suggestion}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
