import { DEFAULT_PROFILE_NAME, readStoredProfile, useOptionalActiveProfile } from './activeProfile';
import type { ScopeProfile } from './oracle';
import { PROFILE_LABEL_PREFIX } from './po';
import { profileLabel } from './profileLabels';

export interface PageProfileScope {
  profile: string;
  label: string;
  loading: boolean;
  error: string | null;
  notice: string | null;
  profiles: ScopeProfile[];
}

export function usePageProfile(): PageProfileScope {
  const context = useOptionalActiveProfile();
  const profile =
    (context ? context.activeProfile || context.serverActiveProfile : readStoredProfile()) ||
    DEFAULT_PROFILE_NAME;
  const profiles = context?.profiles ?? [];
  return {
    profile,
    label: profileLabel(profile, profiles),
    loading: context?.loading ?? false,
    error: context?.error ?? null,
    notice: context?.fallbackNotice ?? null,
    profiles,
  };
}

export function filterStoriesForProfile<T extends { labels?: readonly string[] | null }>(
  stories: readonly T[],
  profile: string
): T[] {
  const selected = profile.trim();
  if (!selected) return [...stories];
  const wanted = `${PROFILE_LABEL_PREFIX}${selected}`;
  return stories.filter(
    ({ labels }) =>
      labels?.includes(wanted) || !labels?.some((label) => label.startsWith(PROFILE_LABEL_PREFIX))
  );
}

export const filterByActiveProfile = filterStoriesForProfile;

export function profileFeatureSet(scope: PageProfileScope): Set<string> {
  const entries = scope.profiles.find(({ name }) => name === scope.profile)?.in_scope ?? [];
  return new Set(
    entries
      .map((entry) => entry.trim().toLowerCase())
      .filter((entry) => entry && !/^(route|param|focus):/.test(entry))
  );
}

export function filterFeaturesForProfile<T extends { name: string; key: string }>(
  features: T[],
  scope: PageProfileScope
): T[] {
  if (scope.error) return features;
  const entries = profileFeatureSet(scope);
  if (entries.size === 0) {
    const hasExplicitScope = scope.profiles.some(
      ({ name, in_scope }) => name === scope.profile && in_scope.some((entry) => entry.trim())
    );
    return hasExplicitScope ? [] : features;
  }

  const terms = [...entries];
  return features.filter(({ name, key }) => {
    const names = [name.toLowerCase(), key.toLowerCase()].filter(Boolean);
    return terms.some((entry) =>
      names.some((candidate) => candidate.includes(entry) || entry.includes(candidate))
    );
  });
}
