import type { BacklogItem } from './helios';
import { DONE_STATES } from './po';

export type FeatureName =
  'Product Owner' | 'Oracle' | 'YouTube Script Writer' | 'Blog Writer' | 'Other';

export interface FeatureProgress {
  feature: FeatureName;
  done: number;
  total: number;
  pct: number;
}

export const FEATURE_ORDER: FeatureName[] = [
  'Product Owner',
  'Oracle',
  'YouTube Script Writer',
  'Blog Writer',
  'Other',
];

const FEATURE_RULES: { feature: FeatureName; keywords: string[] }[] = [
  { feature: 'YouTube Script Writer', keywords: ['script'] },
  { feature: 'Blog Writer', keywords: ['blog', 'writer', 'content'] },
  { feature: 'Oracle', keywords: ['oracle', 'scope'] },
  { feature: 'Product Owner', keywords: ['product owner', 'backlog', 'roadmap', 'po'] },
];

function matchesKeyword(title: string, keyword: string): boolean {
  if (keyword.includes(' ')) return title.includes(keyword);
  return new RegExp(`\\b${keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(title);
}

export function classifyStory(title: string): FeatureName {
  const normalizedTitle = title.toLowerCase();

  for (const rule of FEATURE_RULES) {
    if (rule.keywords.some((keyword) => matchesKeyword(normalizedTitle, keyword))) {
      return rule.feature;
    }
  }

  return 'Other';
}

export function featureProgress(backlog: BacklogItem[]): FeatureProgress[] {
  return FEATURE_ORDER.map((feature) => {
    const items = backlog.filter((item) => classifyStory(item.title) === feature);
    const done = items.filter((item) => DONE_STATES.has(item.state ?? '')).length;
    const total = items.length;

    return {
      feature,
      done,
      total,
      pct: total === 0 ? 0 : Math.round((done / total) * 100),
    };
  });
}
