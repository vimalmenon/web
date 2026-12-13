import { describe, expect, it } from 'vitest';
import { classifyStory, FEATURE_ORDER, featureProgress } from './featureProgress';
import type { BacklogItem } from './helios';

const story = (title: string, state: string): BacklogItem => ({
  identifier: title,
  title,
  state,
  priority: null,
  assignee: null,
  parent: null,
  url: null,
  description: null,
  labels: [],
});

describe('classifyStory', () => {
  it('maps titles to the curated feature buckets', () => {
    expect(classifyStory('Write a script')).toBe('YouTube Script Writer');
    expect(classifyStory('Improve the blog')).toBe('Blog Writer');
    expect(classifyStory('Writer workflow')).toBe('Blog Writer');
    expect(classifyStory('Create content')).toBe('Blog Writer');
    expect(classifyStory('Oracle dashboard')).toBe('Oracle');
    expect(classifyStory('Define scope')).toBe('Oracle');
    expect(classifyStory('Product owner view')).toBe('Product Owner');
    expect(classifyStory('Backlog filters')).toBe('Product Owner');
    expect(classifyStory('Roadmap sync')).toBe('Product Owner');
    expect(classifyStory('PO metrics')).toBe('Product Owner');
    expect(classifyStory('Unrelated infrastructure')).toBe('Other');
  });

  it('keeps single-word matches on word boundaries', () => {
    expect(classifyStory('portfolio report')).toBe('Other');
    expect(classifyStory('javascript description')).toBe('Other');
    expect(classifyStory('microscope')).toBe('Other');
  });
});

describe('featureProgress', () => {
  it('returns ordered rollups and counts all done states', () => {
    const result = featureProgress([
      story('Product Owner one', 'Done'),
      story('Product Owner two', 'Todo'),
      story('Oracle scope', 'Canceled'),
      story('Write a script', 'Archived'),
      story('Blog content', 'Duplicate'),
      story('Unmapped story', 'In Progress'),
    ]);

    expect(result).toEqual([
      { feature: 'Product Owner', done: 1, total: 2, pct: 50 },
      { feature: 'Oracle', done: 1, total: 1, pct: 100 },
      { feature: 'YouTube Script Writer', done: 1, total: 1, pct: 100 },
      { feature: 'Blog Writer', done: 1, total: 1, pct: 100 },
      { feature: 'Other', done: 0, total: 1, pct: 0 },
    ]);
    expect(result.map(({ feature }) => feature)).toEqual(FEATURE_ORDER);
  });

  it('uses zero percent for empty buckets', () => {
    expect(featureProgress([])).toEqual(
      FEATURE_ORDER.map((feature) => ({ feature, done: 0, total: 0, pct: 0 }))
    );
  });
});
