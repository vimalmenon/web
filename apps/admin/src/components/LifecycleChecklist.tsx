import {
  evaluateLifecycleGates,
  type LifecycleGate,
  type LifecycleStory,
} from '../lib/storyStates';
import { Badge, Button, Card, EmptyNote, ErrorNote, Skeleton } from './ui';

export interface LifecycleChecklistProps {
  story?: LifecycleStory | null;
  gates?: LifecycleGate[] | null;
  loading?: boolean;
  error?: string | boolean | null;
  onFix?: (fixTarget: string) => void;
  onRetry?: () => void;
}

const cardClass = 'w-full max-w-full min-w-0 space-y-3';
const rowClass =
  'flex min-w-0 flex-col gap-2 break-words sm:flex-row sm:items-center sm:justify-between';

const fixLabels = new Map([
  ['acceptance_criteria', 'Add acceptance criteria'],
  ['parent', 'Assign parent main-story'],
  ['state', 'Set valid state'],
  ['created_by', 'Set created by'],
  ['started_at', 'Set pickup timestamp'],
  ['completed_at', 'Set finish timestamp'],
]);

export function focusLifecycleFixTarget(fixTarget: string, identifier?: string): boolean {
  const textarea =
    fixTarget === 'acceptance_criteria' && identifier
      ? document.getElementById(`acceptance-criteria-${identifier}`)
      : null;
  const escaped = fixTarget.replace(/["\\]/g, '\\$&');
  const target =
    textarea ??
    document.querySelector<HTMLElement>(`[data-lifecycle-target="${escaped}"]`) ??
    document.querySelector<HTMLElement>('[data-lifecycle-target="story-details"]');
  if (!target) return false;
  if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
  target.focus({ preventScroll: true });
  if (typeof target.scrollIntoView === 'function') {
    target.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }
  return true;
}

function GateBadge({ passed }: { passed: boolean }) {
  return (
    <Badge tone={passed ? 'success' : 'danger'} size="md" className="gap-1">
      <span aria-hidden="true">{passed ? '✓' : '✕'}</span> {passed ? 'Pass' : 'Fail'}
    </Badge>
  );
}

export function LifecycleChecklist({
  story,
  gates,
  loading,
  error,
  onFix,
  onRetry,
}: LifecycleChecklistProps) {
  if (loading) {
    return (
      <Card className={cardClass}>
        <Skeleton rows={4} label="Loading lifecycle gates" />
      </Card>
    );
  }

  if (error) {
    return (
      <Card className={cardClass}>
        <ErrorNote onRetry={onRetry}>
          {typeof error === 'string' ? error : 'Could not load lifecycle gates.'}
        </ErrorNote>
      </Card>
    );
  }

  const lifecycleGates = gates ?? (story ? evaluateLifecycleGates(story) : []);
  if (!lifecycleGates.length) {
    return (
      <Card className={cardClass}>
        <EmptyNote>No lifecycle data available.</EmptyNote>
      </Card>
    );
  }

  const passing = lifecycleGates.filter((gate) => gate.passed).length;
  const allPass = passing === lifecycleGates.length;
  const identifier =
    typeof story?.identifier === 'string' && story.identifier.trim()
      ? story.identifier.trim()
      : undefined;

  return (
    <Card className={cardClass} aria-labelledby="lifecycle-checklist-heading">
      <div className={rowClass}>
        <h2 id="lifecycle-checklist-heading" className="min-w-0 text-base font-semibold">
          Lifecycle v2
        </h2>
        <div className="flex min-w-0 flex-wrap items-center gap-2 sm:justify-end">
          <GateBadge passed={allPass} />
          <p className="min-w-0 break-words text-sm text-muted">
            {passing} of {lifecycleGates.length} gates passing
          </p>
        </div>
      </div>
      {allPass && <p className="text-sm text-success-dark">All gates passing</p>}
      <ul className="space-y-3">
        {lifecycleGates.map((gate) => {
          const fixLabel = fixLabels.get(gate.fixTarget) ?? `Fix ${gate.fixTarget}`;
          return (
            <li
              key={gate.key}
              className={rowClass}
              aria-label={gate.passed ? undefined : `${gate.label} failing — fix ${gate.fixTarget}`}
            >
              <div className="min-w-0 flex-1 break-words">
                <p className="break-words wrap-anywhere">{gate.label}</p>
              </div>
              <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-center">
                <GateBadge passed={gate.passed} />
                {!gate.passed && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="min-h-11 w-full min-w-0 break-words wrap-anywhere sm:w-auto focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                    onClick={() => {
                      onFix?.(gate.fixTarget);
                      focusLifecycleFixTarget(gate.fixTarget, identifier);
                    }}
                    aria-label={fixLabel}
                  >
                    {fixLabel}
                  </Button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

export default LifecycleChecklist;
