const HOUR_MS = 3600 * 1000;
const DAY_MS = 24 * HOUR_MS;

export interface StoryDurations {
  total: string | null;
  worked: string | null;
  inProgress: string | null;
}

export function formatDuration(ms: number | null | undefined): string {
  if (ms == null || !Number.isFinite(ms) || ms <= 0 || ms < HOUR_MS) {
    return '<1h';
  }

  const days = Math.floor(ms / DAY_MS);
  const hours = Math.floor((ms % DAY_MS) / HOUR_MS);

  if (days > 0) {
    return `${days}d${hours > 0 ? ` ${hours}h` : ''}`;
  }

  return `${hours}h`;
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
