import { AlertTriangle } from 'lucide-react';
import {
  AGENT_TONE,
  PRIORITY_TONE,
  priorityLabel,
  SECTION_LABEL_TONE,
  STATE_TONE,
  STORY_LABELS,
  type AgentType,
} from '../../lib/po';
import { computeDurations } from '../../lib/formatDuration';
import { Badge } from './index';

function extractApolloReview(description: string | null | undefined): string | null {
  if (!description) return null;

  const idx = description.indexOf('## Apollo review');
  if (idx === -1) return null;

  const review = description.slice(idx + '## Apollo review'.length).trim();
  return review || null;
}

export function StoryRow({
  identifier,
  title,
  description,
  state,
  priority,
  labels = [],
  category,
  structureCompliant,
  epic,
  createdAt,
  createdBy,
  startedAt,
  completedAt,
  groomingStartedAt,
  groomingCompletedAt,
  left,
  right,
  agent,
}: {
  identifier: string;
  title: string;
  description?: string | null;
  state?: string | null;
  priority?: number | null;
  labels?: string[];
  category?: string | null;
  structureCompliant?: boolean | null;
  epic?: string | null;
  createdAt?: string | null;
  createdBy?: string | null;
  startedAt?: string | null;
  completedAt?: string | null;
  groomingStartedAt?: string | null;
  groomingCompletedAt?: string | null;
  left?: React.ReactNode;
  right?: React.ReactNode;
  agent?: AgentType | null;
}) {
  const apolloReview = extractApolloReview(description);
  const durations = computeDurations(createdAt, startedAt, completedAt);
  const categoryLabel = category?.trim() || 'Uncategorised';

  return (
    <div className="@container w-full min-w-0">
      <div className="flex min-w-0 break-words flex-wrap flex-col gap-2 @sm:flex-row @sm:items-start">
        {left != null && <div className="min-w-0 break-words shrink-0">{left}</div>}
        <p className="w-full min-w-0 break-words text-sm font-semibold text-foreground @sm:w-auto @sm:flex-1">
          <span className="break-all">{identifier}</span> —{' '}
          <span className="break-words">{title}</span>
        </p>
        <div
          className={
            'flex w-full min-w-0 break-words flex-wrap items-center justify-end gap-1 ' +
            '@sm:w-auto @sm:max-w-1/2'
          }
        >
          <Badge wrap tone={category?.trim() ? 'primary' : 'neutral'} className="text-sm">
            {categoryLabel}
          </Badge>
          {state && (
            <Badge wrap tone={STATE_TONE[state] ?? 'neutral'} className="px-1.5 py-0 text-[10px]">
              {state}
            </Badge>
          )}
          {priority !== null && priority !== undefined && (
            <Badge wrap tone={PRIORITY_TONE[priority] ?? 'neutral'}>
              {priorityLabel(priority)}
            </Badge>
          )}
          {structureCompliant === false && (
            <Badge tone="danger" className="gap-1">
              <AlertTriangle size={12} aria-hidden="true" />
              Structure failed
              <span className="sr-only"> — story fails the structure check</span>
            </Badge>
          )}
          {agent && (
            <Badge wrap tone={AGENT_TONE[agent] ?? 'neutral'} className="text-sm">
              {agent}
            </Badge>
          )}
          {createdBy && (
            <Badge wrap tone="neutral" className="text-sm">
              Created by {createdBy}
            </Badge>
          )}
          {labels
            .filter((label) => STORY_LABELS.has(label))
            .map((label) => (
              <Badge
                key={label}
                wrap
                tone={SECTION_LABEL_TONE[label] ?? 'neutral'}
                className="px-1.5 py-0 text-[10px]"
              >
                {label}
              </Badge>
            ))}
          {right}
        </div>
      </div>
      {apolloReview && (
        <div className="mt-2 w-full max-w-full rounded border border-accent/30 bg-accent/5 p-2">
          <Badge wrap tone="info" className="px-1.5 py-0 text-[10px]">
            Apollo review
          </Badge>
          <p className="mt-1 whitespace-pre-wrap break-words text-xs leading-relaxed text-muted">
            {apolloReview}
          </p>
        </div>
      )}
      {epic && <p className="text-[11px] text-muted">epic {epic}</p>}
      {(createdAt || startedAt || completedAt || groomingStartedAt || groomingCompletedAt) && (
        <div className="mt-1 flex flex-wrap items-center justify-end gap-x-3 gap-y-1 text-right">
          {createdAt && (
            <span className="text-[11px] text-muted">
              Created{' '}
              <strong className="font-semibold text-foreground">
                {new Date(createdAt).toLocaleString()}
              </strong>
            </span>
          )}
          {startedAt && (
            <span className="text-[11px] text-muted">
              Started{' '}
              <strong className="font-semibold text-foreground">
                {new Date(startedAt).toLocaleString()}
              </strong>
            </span>
          )}
          {completedAt && (
            <span className="text-[11px] text-muted">
              Completed{' '}
              <strong className="font-semibold text-foreground">
                {new Date(completedAt).toLocaleString()}
              </strong>
            </span>
          )}
          {groomingStartedAt && (
            <span className="text-[11px] text-muted">
              Grooming started{' '}
              <strong className="font-semibold text-foreground">
                {new Date(groomingStartedAt).toLocaleString()}
              </strong>
            </span>
          )}
          {groomingCompletedAt && (
            <span className="text-[11px] text-muted">
              Grooming completed{' '}
              <strong className="font-semibold text-foreground">
                {new Date(groomingCompletedAt).toLocaleString()}
              </strong>
            </span>
          )}
        </div>
      )}
      {durations.total ? (
        <div className="mt-1 flex flex-wrap gap-1">
          <Badge wrap tone="neutral" className="text-sm">
            Total: {durations.total}
          </Badge>
          {durations.worked && (
            <Badge wrap tone="info" className="text-sm">
              Worked: {durations.worked}
            </Badge>
          )}
        </div>
      ) : durations.inProgress ? (
        <p className="mt-1 text-sm text-muted">In progress: {durations.inProgress}</p>
      ) : (
        <p className="mt-1 text-sm text-muted">—</p>
      )}
    </div>
  );
}

// TODO(responsive-audit, COM-2145): Audited StoryRow.tsx against the 375px
// mobile-first, no-horizontal-scroll, responsive-grid, and 44px touch-target rules.
// Compliant — no layout/responsive violations found: no fixed pixel widths,
// no bare grid-cols-N columns (uses @container flex-col with @sm:flex-row and
// wrapped flex rows), break-words/break-all/min-w-0 handle wrapping, and no
// interactive controls requiring min-h-11 are rendered in this component
// (caller-supplied left/right slot controls own their touch-target sizing).

// TODO(a11y-contrast, COM-2141): WCAG AA contrast / colour-only audit of
// StoryRow.tsx (audit 2026-12-18). Contrast failures:
// - `text-muted` #64748b on `bg-background` #f3f7fa = 4.42:1 (< 4.5:1) for the
//   epic label and 11px created/started/completed timestamps, and neutral Badge
//   text when the row sits on the page background (4.76:1 on white).
// - `text-muted` #64748b on the `bg-accent/5` Apollo review panel over
//   `bg-background` (~#e7f4f8) = 4.24:1 (< 4.5:1); over `bg-surface` it is
//   4.54:1 (marginal pass).
// - `border-accent/30` (#b4e9f2) around the Apollo review panel on
//   `bg-background`/`bg-surface` = ~1.26-1.32:1 (< 3:1 UI boundary).
// - Shared Badge tone borders (primary/40 1.81:1, info/40 1.45:1, success/40
//   1.59:1, warning/40 1.79:1, danger/40 2.08:1) and neutral border-border
//   1.23:1 are below 3:1 (also recorded in ui/index.tsx).
// Passing: state/priority/agent/label tone text all >= 4.68:1 on their tints;
// title/identifier text-foreground passes.
// Colour-only signalling: none found — every Badge (state, priority via
// priorityLabel, agent, category, labels, Created by, Apollo review) renders a
// visible text label; tone colour is redundant emphasis, with no colour-only
// status dots or aria-less indicators.
