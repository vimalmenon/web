import type { StoryFeatureRollupItem } from './helios';

export interface FeatureProgressItem extends StoryFeatureRollupItem {
  pct: number;
}

export function pctOf(done: number, total: number): number {
  return total === 0 ? 0 : Math.round((done / total) * 100);
}

export function toFeatureProgress(items: StoryFeatureRollupItem[]): FeatureProgressItem[] {
  return items.map(({ feature, done, total }) => ({
    feature,
    done,
    total,
    pct: pctOf(done, total),
  }));
}

export function isRollupStale(
  computedAt: string | undefined,
  staleAfterMinutes: number | undefined,
  now: number = Date.now()
): boolean {
  if (
    !computedAt ||
    Number.isNaN(Date.parse(computedAt)) ||
    !staleAfterMinutes ||
    staleAfterMinutes <= 0
  ) {
    return false;
  }

  return now - Date.parse(computedAt) > staleAfterMinutes * 60_000;
}
