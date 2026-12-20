import { PROFILE_LABEL_PREFIX } from './po';

export interface ProfileLabeledStory {
  labels?: string[] | null;
}

/**
 * Returns only stories with an exact `profile:<selected>` label, or a full copy
 * of the list when the selection is missing or blank. Does not mutate the input.
 */
export function filterStoriesByProfile<T extends { labels?: readonly string[] | null }>(
  stories: readonly T[],
  profile?: string | null
): T[] {
  const selected = typeof profile === 'string' ? profile.trim() : '';
  if (!selected) return [...stories];
  const wanted = `${PROFILE_LABEL_PREFIX}${selected}`;
  return stories.filter((story) => Array.isArray(story.labels) && story.labels.includes(wanted));
}

export const filterByProfile = filterStoriesByProfile;
export const filterStoriesBySelectedProfile = filterStoriesByProfile;
