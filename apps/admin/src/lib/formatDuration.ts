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

export function computeDurations(
  createdAt: string | null | undefined,
  startedAt: string | null | undefined,
  completedAt: string | null | undefined,
  now = Date.now()
): StoryDurations {
  const createdMs = createdAt == null ? NaN : Date.parse(createdAt);
  const startedMs = startedAt == null ? NaN : Date.parse(startedAt);
  const completedMs = completedAt == null ? NaN : Date.parse(completedAt);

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
      !Number.isFinite(completedMs) && Number.isFinite(startedMs) && Number.isFinite(createdMs)
        ? formatDuration(now - createdMs)
        : null,
  };
}
