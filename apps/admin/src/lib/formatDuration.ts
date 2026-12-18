const MINUTE_MS = 60 * 1000;
const HOUR_MS = 3600 * 1000;
const DAY_MS = 24 * HOUR_MS;

export interface StoryDurations {
  total: string | null;
  worked: string | null;
  inProgress: string | null;
}

/**
 * Formats durations using floored minute values rather than rounding them.
 */
export function formatDuration(ms: number | null | undefined): string {
  if (ms == null || !Number.isFinite(ms) || ms <= 0) {
    return '—';
  }

  if (ms < MINUTE_MS) {
    return '<1m';
  }

  if (ms < HOUR_MS) {
    return `${Math.floor(ms / MINUTE_MS)}m`;
  }

  const days = Math.floor(ms / DAY_MS);
  const hours = Math.floor((ms % DAY_MS) / HOUR_MS);

  if (days > 0) {
    return `${days}d${hours > 0 ? ` ${hours}h` : ''}`;
  }

  const minutes = Math.floor((ms % HOUR_MS) / MINUTE_MS);
  return `${hours}h${minutes > 0 ? ` ${minutes}m` : ''}`;
}

/**
 * Parses a timestamp defensively: only trimmed, non-empty strings are accepted
 * and anything unparseable yields NaN so callers return null instead of coercing.
 */
function parseTimestamp(value: unknown): number {
  if (typeof value !== 'string') return NaN;
  const trimmed = value.trim();
  if (trimmed === '') return NaN;
  const parsed = Date.parse(trimmed);
  return Number.isFinite(parsed) ? parsed : NaN;
}

export function computeDurations(
  createdAt: string | null | undefined,
  startedAt: string | null | undefined,
  completedAt: string | null | undefined,
  now = Date.now()
): StoryDurations {
  const createdMs = parseTimestamp(createdAt);
  const startedMs = parseTimestamp(startedAt);
  const completedMs = parseTimestamp(completedAt);

  return {
    total:
      Number.isFinite(completedMs) && Number.isFinite(createdMs)
        ? formatDuration(completedMs - createdMs)
        : null,
    worked:
      Number.isFinite(completedMs) && Number.isFinite(startedMs)
        ? formatDuration(completedMs - startedMs)
        : null,
    inProgress:
      !Number.isFinite(completedMs) && Number.isFinite(startedMs)
        ? formatDuration(now - startedMs)
        : null,
  };
}
