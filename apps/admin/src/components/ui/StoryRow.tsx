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
  epic,
  createdAt,
  createdBy,
  startedAt,
  completedAt,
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
  epic?: string | null;
  createdAt?: string | null;
  createdBy?: string | null;
  startedAt?: string | null;
  completedAt?: string | null;
  left?: React.ReactNode;
  right?: React.ReactNode;
  agent?: AgentType | null;
}) {
  const apolloReview = extractApolloReview(description);
  const durations = computeDurations(createdAt, startedAt, completedAt);
  const categoryLabel = category?.trim() || 'Uncategorised';

  return (
    <div className="@container w-full min-w-0">
      <div className="flex flex-col gap-2 @sm:flex-row @sm:items-start">
        {left}
        <p className="w-full min-w-0 break-words text-sm font-semibold text-foreground @sm:w-auto @sm:flex-1">
          <span className="break-all">{identifier}</span> —{' '}
          <span className="break-words">{title}</span>
        </p>
        <div className="flex w-full min-w-0 flex-wrap items-center justify-end gap-1 @sm:w-auto @sm:max-w-1/2">
          <Badge tone={category?.trim() ? 'primary' : 'neutral'} className="text-sm">
            {categoryLabel}
          </Badge>
          {state && (
            <Badge tone={STATE_TONE[state] ?? 'neutral'} className="px-1.5 py-0 text-[10px]">
              {state}
            </Badge>
          )}
          {priority !== null && priority !== undefined && (
            <Badge tone={PRIORITY_TONE[priority] ?? 'neutral'}>{priorityLabel(priority)}</Badge>
          )}
          {agent && (
            <Badge tone={AGENT_TONE[agent] ?? 'neutral'} className="text-sm">
              {agent}
            </Badge>
          )}
          {createdBy && (
            <Badge tone="neutral" className="max-w-full wrap-anywhere text-sm">
              Created by {createdBy}
            </Badge>
          )}
          {labels
            .filter((label) => STORY_LABELS.has(label))
            .map((label) => (
              <Badge
                key={label}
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
          <Badge tone="info" className="px-1.5 py-0 text-[10px]">
            Apollo review
          </Badge>
          <p className="mt-1 whitespace-pre-wrap break-words text-xs leading-relaxed text-muted">
            {apolloReview}
          </p>
        </div>
      )}
      {epic && <p className="text-[11px] text-muted">epic {epic}</p>}
      {(createdAt || startedAt || completedAt) && (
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
        </div>
      )}
      {durations.total ? (
        <div className="mt-1 flex flex-wrap gap-1">
          <Badge tone="neutral" className="text-sm">
            Total: {durations.total}
          </Badge>
          {durations.worked && (
            <Badge tone="info" className="text-sm">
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
