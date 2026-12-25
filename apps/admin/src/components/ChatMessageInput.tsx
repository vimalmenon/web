import { Send } from 'lucide-react';
import { Textarea } from './ui';

export default function ChatMessageInput({
  value,
  onChange,
  onSubmit,
  placeholder = '',
  loading = false,
  sendLabel = 'Ask',
  ariaLabel = 'Ask a question',
  className = '',
}: {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  placeholder?: string;
  loading?: boolean;
  sendLabel?: string;
  ariaLabel?: string;
  className?: string;
}) {
  return (
    <form
      className={'mt-6 flex items-center gap-2 ' + className}
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
    >
      <Textarea
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        aria-label={ariaLabel}
        className="px-4 py-2.5"
      />
      <button
        type="submit"
        disabled={loading || !value.trim()}
        aria-label={sendLabel}
        className="flex shrink-0 items-center gap-2 rounded-card bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
      >
        <Send aria-hidden="true" className="h-4 w-4" />
        {sendLabel}
      </button>
    </form>
  );
}
