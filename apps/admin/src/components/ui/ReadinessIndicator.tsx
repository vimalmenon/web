import { AlertTriangle, CheckCircle2, CircleHelp } from 'lucide-react';
import type { PrerequisiteState } from '../../lib/prerequisiteReadiness';
import { Badge } from './index';

const indicators = {
  ready: { tone: 'success', Icon: CheckCircle2, label: 'Ready' },
  unmet: { tone: 'warning', Icon: AlertTriangle, label: 'Prerequisite unmet' },
  unconfirmed: { tone: 'neutral', Icon: CircleHelp, label: 'Unconfirmed' },
} as const;

export function ReadinessIndicator({
  state,
  reason,
}: {
  state: PrerequisiteState;
  reason?: string;
}) {
  const { tone, Icon, label } = indicators[state];

  return (
    <div role="status" className="mt-2 flex min-w-0 flex-col gap-2 sm:flex-row sm:items-center">
      <Badge tone={tone} className="gap-1">
        <Icon size={14} aria-hidden="true" />
        {label}
      </Badge>
      {state === 'unmet' && (
        <>
          {reason && <p className="min-w-0 break-words text-sm text-muted">{reason}</p>}
          <a
            href="/stories/readiness"
            className="inline-flex min-h-11 w-full items-center text-sm font-medium text-primary underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:w-auto"
          >
            View readiness check
          </a>
        </>
      )}
    </div>
  );
}
