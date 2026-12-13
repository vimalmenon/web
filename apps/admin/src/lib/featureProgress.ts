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
