import {
  PRIORITY_TONE,
  priorityLabel,
  SECTION_LABEL_TONE,
  STATE_TONE,
  STORY_LABELS,
} from '../../lib/po';
import { Badge } from './index';

export function StoryRow({
  identifier,
  title,
  state,
  priority,
  labels = [],
  epic,
  createdAt,
  right,
}: {
  identifier: string;
  title: string;
  state?: string | null;
  priority?: number | null;
  labels?: string[];
  epic?: string | null;
  createdAt?: string | null;
  right?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0 flex-1">
        <p className="break-words text-sm font-medium text-foreground">
          {identifier} — {title}
        </p>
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
