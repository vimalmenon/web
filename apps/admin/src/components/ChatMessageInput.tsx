import { Send } from 'lucide-react';
import { Button, Textarea } from './ui';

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
      <Button
        variant="primary"
        type="submit"
        disabled={loading || !value.trim()}
        ariaLabel={sendLabel}
      >
        <Send aria-hidden="true" className="h-4 w-4" />
        {sendLabel}
      </Button>
    </form>
  );
}
