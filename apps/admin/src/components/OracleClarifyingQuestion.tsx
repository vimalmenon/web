import { useState } from 'react';
import { HelpCircle, Sparkles } from 'lucide-react';
import { Button, Card } from './ui';

interface OracleClarifyingQuestionProps {
  question: string;
  onSubmit: (clarification: string) => void | Promise<void>;
  loading?: boolean;
  submitLabel?: string;
  placeholder?: string;
  ariaLabel?: string;
}

export default function OracleClarifyingQuestion({
  question,
  onSubmit,
  loading = false,
  submitLabel = 'Answer',
  placeholder = 'Explain in simple text…',
  ariaLabel = 'Clarification',
}: OracleClarifyingQuestionProps) {
  const [clarification, setClarification] = useState('');

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const value = clarification.trim();
    if (!value || loading) return;

    await onSubmit(value);
    setClarification('');
  };

  return (
    <Card as="section" className="border-accent bg-accent/5">
      <div className="flex items-start gap-3">
        <HelpCircle
          aria-hidden
          className="mt-0.5 h-5 w-5 shrink-0 text-accent"
        />
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-semibold text-accent">
            The Oracle needs clarification
          </h3>
          <p className="mt-1 break-words text-sm">{question}</p>

          <form className="mt-4 space-y-3" onSubmit={handleSubmit}>
            <textarea
              value={clarification}
              onChange={(event) => setClarification(event.target.value)}
              placeholder={placeholder}
              aria-label={ariaLabel}
              rows={3}
              className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-foreground placeholder:text-muted focus:border-primary focus:outline-none"
              disabled={loading}
            />
            <Button
              type="submit"
              variant="primary"
              disabled={loading || !clarification.trim()}
            >
              <Sparkles aria-hidden className="h-4 w-4" />
              {loading ? 'Thinking…' : submitLabel}
            </Button>
          </form>
        </div>
      </div>
    </Card>
  );
}
