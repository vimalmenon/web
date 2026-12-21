import type { BacklogItem } from './helios';

export const DEFAULT_AGING_THRESHOLD_DAYS = 14;
const MS_PER_DAY = 86_400_000;
type AgeTimestampField =
  'created_at' | 'grooming_started_at' | 'started_at' | 'picked_at' | 'completed_at';
type AgeItem = Partial<Pick<BacklogItem, 'state' | AgeTimestampField>>;

const STATE_TIMESTAMP_FIELDS: Record<string, readonly AgeTimestampField[]> = {
  Backlog: ['created_at'],
  Grooming: ['grooming_started_at', 'created_at'],
  'In Progress': ['started_at', 'picked_at'],
  'In Review': ['started_at'],
  Done: ['completed_at'],
};

function parseTimestamp(value: string | null | undefined): number | null {
  if (!value) return null;
  const parsed = Date.parse(value);
  return Number.isNaN(parsed) ? null : parsed;
}

export function daysInState(item: AgeItem, now: Date = new Date()): number | null {
  const state = item.state?.trim();
  if (!state || !Object.prototype.hasOwnProperty.call(STATE_TIMESTAMP_FIELDS, state)) return null;
  const fields = STATE_TIMESTAMP_FIELDS[state];
  const nowMs = now.getTime();
  if (!Number.isFinite(nowMs)) return null;
  let startMs: number | null = null;
  for (const field of fields) {
    startMs = parseTimestamp(item[field]);
    if (startMs !== null) break;
  }
  if (startMs === null) return null;
  const elapsed = nowMs - startMs;
  if (!Number.isFinite(elapsed) || elapsed < 0) return null;
  return Math.floor(elapsed / MS_PER_DAY);
}

export function isAging(
  days: number | null | undefined,
  threshold: number = DEFAULT_AGING_THRESHOLD_DAYS
): boolean {
  return typeof days === 'number' && Number.isFinite(days) && days >= threshold;
}
