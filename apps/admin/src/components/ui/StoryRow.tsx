import {
  PRIORITY_TONE,
  priorityLabel,
  SECTION_LABEL_TONE,
  STATE_TONE,
  STORY_LABELS,
} from '../../lib/po';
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
  epic,
  createdAt,
  right,
}: {
  identifier: string;
  title: string;
  description?: string | null;
  state?: string | null;
  priority?: number | null;
  labels?: string[];
  epic?: string | null;
  createdAt?: string | null;
  right?: React.ReactNode;
}) {
  const apolloReview = extractApolloReview(description);

  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0 flex-1">
        <p className="break-words text-sm font-medium text-foreground">
          {identifier} — {title}
        </p>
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
        {state && (
          <p className="mt-1">
            <Badge tone={STATE_TONE[state] ?? 'neutral'} className="px-1.5 py-0 text-[10px]">
              {state}
            </Badge>
          </p>
        )}
        {epic && <p className="text-[11px] text-muted">epic {epic}</p>}
        {createdAt && (
          <p className="text-[11px] text-muted">Created {new Date(createdAt).toLocaleString()}</p>
        )}
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-1 sm:justify-end">
        {priority !== null && priority !== undefined && (
          <Badge tone={PRIORITY_TONE[priority] ?? 'neutral'}>{priorityLabel(priority)}</Badge>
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
  );
}
