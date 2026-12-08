import { ArrowLeft, ArrowRight } from 'lucide-react';
import { PHASES } from '../lib/helios';
import { Button } from './ui';

const PHASE_LABELS: Record<string, string> = {
  idea: 'Idea',
  research: 'Research',
  outline: 'Outline',
  draft: 'Draft',
  revise: 'Revise',
  ready: 'Ready',
  done: 'Done',
};

/**
 * Horizontal phase stepper for a content item. Shows the ordered phases with
 * the current one highlighted (completed ones outlined, upcoming dimmed), plus
 * Back / Advance controls so the owner drives the pipeline one phase at a time.
 */
export default function PhaseStepper({
  current,
  onAdvance,
  onBack,
  busy,
}: {
  current: string;
  onAdvance: () => void;
  onBack: () => void;
  busy: boolean;
}) {
  const idx = PHASES.indexOf(current as (typeof PHASES)[number]);
  const atStart = idx <= 0;
  const atEnd = idx >= PHASES.length - 1;

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {PHASES.map((p, i) => {
        const active = p === current;
        const done = i < idx;
        return (
          <span
            key={p}
            className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
              active
                ? 'bg-primary text-primary-foreground'
                : done
                  ? 'border border-primary/40 text-primary'
                  : 'border border-border text-muted'
            }`}
          >
            {PHASE_LABELS[p] ?? p}
          </span>
        );
      })}

      <span className="ml-2 flex items-center gap-1.5">
        <Button
          variant="outline"
          size="sm"
          onClick={onBack}
          disabled={atStart || busy}
          aria-label="Back a phase"
        >
          <ArrowLeft aria-hidden className="h-3.5 w-3.5" />
          Back
        </Button>
        <Button
          variant="primary"
          size="sm"
          onClick={onAdvance}
          disabled={atEnd || busy}
          aria-label="Advance to next phase"
        >
          {busy ? '…' : 'Advance'}
          {!busy && <ArrowRight aria-hidden className="h-3.5 w-3.5" />}
        </Button>
      </span>
    </div>
  );
}
