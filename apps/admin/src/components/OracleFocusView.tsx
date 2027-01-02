import { Brain } from 'lucide-react';
import { Card, EmptyNote } from './ui';
import type { OracleFocus } from '../lib/oracle';

interface OracleFocusViewProps {
  focus: OracleFocus | null;
  loading?: boolean;
}

export default function OracleFocusView({ focus, loading }: OracleFocusViewProps) {
  if (loading) {
    return (
      <Card as="section" aria-busy="true">
        <div className="animate-pulse space-y-4">
          <div className="flex items-center gap-2">
            <div className="h-5 w-5 rounded bg-muted" />
            <div className="h-5 w-32 rounded bg-muted" />
          </div>
          <div className="space-y-2">
            <div className="h-4 w-full rounded bg-muted" />
            <div className="h-4 w-3/4 rounded bg-muted" />
          </div>
        </div>
      </Card>
    );
  }

  if (!focus) {
    return (
      <Card as="section">
        <div className="flex items-center gap-2">
          <Brain aria-hidden className="h-5 w-5 shrink-0 text-primary" />
          <h2 className="min-w-0 break-words text-lg font-semibold">Oracle Focus</h2>
        </div>
        <div className="mt-4">
          <EmptyNote>No focus details yet.</EmptyNote>
        </div>
      </Card>
    );
  }

  const { focus: focusStatement, top_guidelines, recent_decisions } = focus;

  // Show empty state if no details available (matching original OraclePage logic)
  const hasDetails = top_guidelines.length > 0 || recent_decisions.length > 0;

  return (
    <Card as="section" className="space-y-5">
      {/* Focus Statement */}
      <div className="flex items-start gap-3">
        <Brain aria-hidden className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
        <div className="min-w-0">
          <h2 className="text-lg font-semibold">Oracle Focus</h2>
          <p className="mt-1 break-words text-sm font-semibold">{focusStatement}</p>
        </div>
      </div>

      {!hasDetails ? (
        <EmptyNote>No focus details yet.</EmptyNote>
      ) : (
        <>
          {/* Top Guidelines */}
          {top_guidelines.length > 0 && (
            <div className="space-y-2 text-sm text-muted">
              {top_guidelines.map((guideline) => (
                <p key={guideline.id} className="break-words">
                  [{guideline.category}] {guideline.title}
                </p>
              ))}
            </div>
          )}

          {/* Recent Decisions */}
          {recent_decisions.length > 0 && (
            <div className="space-y-2 text-sm text-muted">
              {recent_decisions.map((item) => (
                <p key={item.id} className="break-words">
                  Q: {item.question} — Decision: {item.decision}
                </p>
              ))}
            </div>
          )}
        </>
      )}
    </Card>
  );
}
