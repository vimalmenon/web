import { describe, expect, it } from 'vitest';
import { filterByProfile, filterStoriesByProfile, filterStoriesBySelectedProfile } from './stories';

const first = Object.freeze({ id: 'z', labels: Object.freeze(['UI', 'profile:admin']) });
const second = Object.freeze({
  id: 'a',
  labels: Object.freeze(['profile:completeautomate', 'profile:admin']),
});
const vimalmenon = { id: 'v', labels: ['profile:vimalmenon'] };
const stories = Object.freeze([
  first,
  { id: 'near-miss', labels: ['profile:admins'] },
  vimalmenon,
  { id: 'empty', labels: [] },
  { id: 'missing' },
  { id: 'null', labels: null },
  second,
]);

describe('filterStoriesByProfile', () => {
  it('matches exact labels and preserves order and identity without mutating the input', () => {
    const result = filterStoriesByProfile(stories, ' admin ');

    expect(result.map((story) => story.id)).toEqual(['z', 'a']);
    expect(result[0]).toBe(first);
    expect(result[1]).toBe(second);
  });

  it('matches other selected profiles', () => {
    expect(filterStoriesByProfile(stories, 'completeautomate')).toEqual([second]);
    expect(filterStoriesByProfile(stories, 'vimalmenon')).toEqual([vimalmenon]);
  });

  it.each([undefined, null, '', ' \t '])('returns a full copy for selection %j', (profile) => {
    const result = filterStoriesByProfile(stories, profile);

    expect(result).not.toBe(stories);
    expect(result).toEqual(stories);
    result.forEach((story, index) => expect(story).toBe(stories[index]));
  });

  it('returns an empty list when there are no stories', () => {
    expect(filterStoriesByProfile([], 'admin')).toEqual([]);
  });

  it('exports both aliases as the same function', () => {
    expect(filterByProfile).toBe(filterStoriesByProfile);
    expect(filterStoriesBySelectedProfile).toBe(filterStoriesByProfile);
  });
});
