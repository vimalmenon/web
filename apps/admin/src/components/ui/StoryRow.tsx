import { Check, X } from 'lucide-react';
import {
  AGENT_TONE,
  getStoryStateTone,
  PRIORITY_TONE,
  priorityLabel,
  SECTION_LABEL_TONE,
  STORY_LABELS,
  STORY_STATE,
  storyProfile,
  type AgentType,
} from '../../lib/po';
import { computeDurations } from '../../lib/formatDuration';
import { isAging, DEFAULT_AGING_THRESHOLD_DAYS } from '../../lib/storyAge';
import ProfileBadge from '../ProfileBadge';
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
  ageDays,
  agingThresholdDays = DEFAULT_AGING_THRESHOLD_DAYS,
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
  ageDays?: number | null;
  agingThresholdDays?: number;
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
  const profile = storyProfile(labels);
  const ageState = state?.trim() || 'Unknown';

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
            'flex w-full min-w-0 shrink-0 break-words flex-wrap items-center justify-end gap-1 ' +
            '@sm:w-auto @sm:max-w-1/2'
          }
        >
          <Badge wrap tone={category?.trim() ? 'primary' : 'neutral'} className="text-sm">
            {categoryLabel}
          </Badge>
          {profile && (
            <ProfileBadge profile={profile} prefix="Profile: " size="sm" className="px-1.5 py-0" />
          )}
          {state && (
            <Badge
              wrap
              tone={getStoryStateTone(state) ?? 'neutral'}
              className="px-1.5 py-0 text-xs"
            >
              {state}
            </Badge>
          )}
          {ageDays !== undefined &&
            (ageDays === null ? (
              <span className="min-w-0 break-words text-xs text-muted" title="Age unavailable">
                {'—'}
              </span>
            ) : ageState === STORY_STATE.DONE ? (
              <span className="min-w-0 break-words text-xs text-muted">
                {`${ageDays}d in ${STORY_STATE.DONE}`}
              </span>
            ) : (
              <span className="flex min-w-0 flex-wrap items-center gap-1 break-words">
                <span className="text-xs text-muted">{`${ageDays}d in ${ageState}`}</span>
                {isAging(ageDays, agingThresholdDays) && (
                  <>
                    <Badge wrap tone="warning" className="min-w-0 whitespace-normal break-words">
                      {`Stuck ${ageDays}d`}
                    </Badge>
                    <span className="sr-only">
                      {`Stuck in ${ageState} for ${ageDays} days (threshold ${agingThresholdDays} days)`}
                    </span>
                  </>
                )}
              </span>
            ))}
          {priority !== null && priority !== undefined && (
            <Badge wrap tone={PRIORITY_TONE[priority] ?? 'neutral'}>
              {priorityLabel(priority)}
            </Badge>
          )}
          {structureCompliant === false && (
            <Badge tone="danger" className="shrink-0 gap-1">
              <X size={12} aria-hidden="true" />
              Structure failed
              <span className="sr-only"> — story fails the structure check</span>
            </Badge>
          )}
          {structureCompliant === true && (
            <Badge tone="success" className="shrink-0 gap-1">
              <Check size={12} aria-hidden="true" />
              Structure passed
              <span className="sr-only"> — story passes the structure check</span>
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
                className="px-1.5 py-0 text-xs"
              >
                {label}
              </Badge>
            ))}
          {right}
        </div>
      </div>
      {apolloReview && (
        <div className="mt-2 w-full max-w-full rounded border border-accent bg-accent/5 p-2">
          <Badge wrap tone="info" className="px-1.5 py-0 text-xs">
            Apollo review
          </Badge>
          <p className="mt-1 whitespace-pre-wrap break-words text-xs leading-relaxed text-muted">
            {apolloReview}
          </p>
        </div>
      )}
      {epic && <p className="text-xs text-muted">epic {epic}</p>}
      {(createdAt || startedAt || completedAt || groomingStartedAt || groomingCompletedAt) && (
        <div className="mt-1 flex flex-wrap items-center justify-end gap-x-3 gap-y-1 text-right">
          {createdAt && (
            <span className="text-xs text-muted">
              Created{' '}
              <strong className="font-semibold text-foreground">
                {new Date(createdAt).toLocaleString()}
              </strong>
            </span>
          )}
          {startedAt && (
            <span className="text-xs text-muted">
              Started{' '}
              <strong className="font-semibold text-foreground">
                {new Date(startedAt).toLocaleString()}
              </strong>
            </span>
          )}
          {completedAt && (
            <span className="text-xs text-muted">
              Completed{' '}
              <strong className="font-semibold text-foreground">
                {new Date(completedAt).toLocaleString()}
              </strong>
            </span>
          )}
          {groomingStartedAt && (
            <span className="text-xs text-muted">
              Grooming started{' '}
              <strong className="font-semibold text-foreground">
                {new Date(groomingStartedAt).toLocaleString()}
              </strong>
            </span>
          )}
          {groomingCompletedAt && (
            <span className="text-xs text-muted">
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

// WCAG AA contrast verified (COM-4035): palette tokens and solid tone borders meet AA (normal text >= 4.5:1; UI boundaries >= 3:1).
