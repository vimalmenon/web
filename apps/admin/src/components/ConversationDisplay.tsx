export interface ConversationTurn {
  question: string;
  answer: string;
}

export default function ConversationDisplay({
  turns,
  onReset,
  resetLabel = 'Start new conversation',
}: {
  turns: ConversationTurn[];
  onReset?: () => void;
  resetLabel?: string;
}) {
  if (turns.length === 0) return null;

  return (
    <div className="mt-6">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold uppercase tracking-wide text-muted">Conversation</h3>
        <button
          type="button"
          onClick={onReset}
          className="text-xs font-medium text-primary hover:underline"
        >
          {resetLabel}
        </button>
      </div>
      <ul className="mt-3 divide-y divide-border rounded-card border border-border bg-surface">
        {turns.map((turn, i) => (
          <li key={i} className="px-4 py-3">
            <p className="text-sm font-medium text-foreground">{turn.question}</p>
            <p className="mt-1 whitespace-pre-wrap break-words text-sm text-muted">{turn.answer}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
