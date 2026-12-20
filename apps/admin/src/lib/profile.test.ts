import { describe, expect, it } from 'vitest';

import {
  DEFAULT_STORY_PROFILE,
  matchesProfileFilter,
  PROFILE_OPTIONS,
  STORY_PROFILES,
  storyProfile,
} from './po';

describe('story profile helpers', () => {
  it('offers the three story profiles and defaults to admin', () => {
    expect(STORY_PROFILES).toEqual(['admin', 'completeautomate', 'vimalmenon']);
    expect(PROFILE_OPTIONS.map((option) => option.value)).toEqual(STORY_PROFILES);
    expect(DEFAULT_STORY_PROFILE).toBe('admin');
  });

  it('reads the profile from a profile: label and ignores other labels', () => {
    expect(storyProfile(['Backend', 'profile:completeautomate'])).toBe('completeautomate');
    expect(storyProfile(['Backend'])).toBeNull();
    expect(storyProfile(undefined)).toBeNull();
    expect(storyProfile([])).toBeNull();
  });

  it('matches every story when the filter is all', () => {
    expect(matchesProfileFilter({ labels: ['profile:admin'] }, 'all')).toBe(true);
    expect(matchesProfileFilter({ labels: [] }, 'all')).toBe(true);
  });

  it('filters by the story profile label', () => {
    const story = { labels: ['profile:admin'] };
    expect(matchesProfileFilter(story, 'admin')).toBe(true);
    expect(matchesProfileFilter(story, 'vimalmenon')).toBe(false);
    expect(matchesProfileFilter({ labels: [] }, 'admin')).toBe(false);
  });
});
