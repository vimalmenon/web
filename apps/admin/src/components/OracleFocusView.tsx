import { Brain, Target, Lightbulb, History } from 'lucide-react';
import { Card, Badge, EmptyNote } from './ui';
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
          <EmptyNote>No focus set. Use the focus controls below to guide the Oracle.</EmptyNote>
        </div>
      </Card>
    );
  }

  const { focus: focusStatement, top_guidelines, recent_decisions, focused, defocused } = focus;

  return (
    <Card as="section" className="space-y-5">
      {/* Focus Statement */}
      <div className="flex items-start gap-3">
        <Brain aria-hidden className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
        <div className="min-w-0">
          <h2 className="text-lg font-semibold">Oracle Focus</h2>
          <p className="mt-1 break-words text-sm text-muted">{focusStatement}</p>
        </div>
      </div>

      {/* Focused/Defocused Targets */}
      {(focused.length > 0 || defocused.length > 0) && (
        <div className="flex flex-wrap items-center gap-4 border-t border-border pt-4">
          {focused.length > 0 && (
            <div className="flex items-center gap-2">
              <Target aria-hidden className="h-4 w-4 shrink-0 text-success" />
              <span className="text-xs font-medium text-muted">Focused:</span>
              <div className="flex flex-wrap gap-1">
                {focused.map((target) => (
                  <Badge key={target} tone="success" className="text-xs">
                    {target}
                  </Badge>
                ))}
              </div>
            </div>
          )}
          {defocused.length > 0 && (
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-muted">Defocused:</span>
              <div className="flex flex-wrap gap-1">
                {defocused.map((target) => (
                  <Badge key={target} tone="neutral" className="text-xs">
                    {target}
                  </Badge>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Top Guidelines */}
      {top_guidelines.length > 0 && (
        <div className="border-t border-border pt-4">
          <div className="mb-2 flex items-center gap-2">
            <Lightbulb aria-hidden className="h-4 w-4 shrink-0 text-accent" />
            <h3 className="text-sm font-medium">Top Guidelines</h3>
          </div>
          <ul className="space-y-2">
            {top_guidelines.slice(0, 3).map((guideline) => (
              <li
                key={guideline.id}
                className="rounded-lg border border-border bg-surface px-3 py-2"
              >
                <p className="break-words text-sm font-medium">{guideline.title}</p>
                <p className="mt-0.5 break-words text-xs text-muted line-clamp-2">
                  {guideline.content}
                </p>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Recent Decisions */}
      {recent_decisions.length > 0 && (
        <div className="border-t border-border pt-4">
          <div className="mb-2 flex items-center gap-2">
            <History aria-hidden className="h-4 w-4 shrink-0 text-muted" />
            <h3 className="text-sm font-medium">Recent Decisions</h3>
          </div>
          <ul className="space-y-2">
            {recent_decisions.slice(0, 3).map((decision) => (
              <li
                key={decision.id}
                className="rounded-lg border border-border px-3 py-2"
              >
                <p className="break-words text-sm font-medium">{decision.question}</p>
                <p className="mt-0.5 break-words text-xs text-muted line-clamp-2">
                  {decision.decision}
                </p>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Card>
  );
}
