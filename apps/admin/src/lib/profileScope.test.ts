import { renderHook } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import * as activeProfile from './activeProfile';
import type { ScopeProfile } from './oracle';
import {
  filterFeaturesForProfile,
  filterStoriesForProfile,
  profileFeatureSet,
  usePageProfile,
} from './profileScope';

const profile: ScopeProfile = {
  name: 'vimalmenon',
  label: 'Vimal Menon',
  scope_text: '',
  in_scope: [' Product Owner ', 'BLOG', 'route:/wiki', 'param:tab', 'focus:wiki'],
  out_of_scope: [],
  created_at: null,
  updated_at: null,
};

afterEach(() => {
  localStorage.removeItem(activeProfile.ACTIVE_PROFILE_STORAGE_KEY);
  vi.restoreAllMocks();
});

it('uses stored or default profile settings without a provider', () => {
  const { result, rerender } = renderHook(usePageProfile);
  expect(result.current).toEqual({
    profile: 'admin',
    label: 'Admin',
    loading: false,
    error: null,
    notice: null,
    profiles: [],
  });

  activeProfile.storeProfile(profile.name);
  rerender();
  expect(result.current).toMatchObject({ profile: profile.name, label: 'Vimal Menon' });
});

it('uses the context profile or server fallback and retains its status', () => {
  const context: activeProfile.ActiveProfileContextValue = {
    activeProfile: '',
    serverActiveProfile: profile.name,
    profiles: [profile],
    allocations: { admin: 20, vimalmenon: 30, completeautomate: 50 },
    loading: true,
    error: 'Unavailable',
    fallbackNotice: 'Using the server profile.',
    setActiveProfile: vi.fn(),
    reload: vi.fn(),
  };
  const hook = vi.spyOn(activeProfile, 'useOptionalActiveProfile').mockReturnValue(context);
  const { result, rerender } = renderHook(usePageProfile);
  expect(result.current).toEqual({
    profile: profile.name,
    label: profile.label,
    profiles: [profile],
    loading: true,
    error: 'Unavailable',
    notice: 'Using the server profile.',
  });

  hook.mockReturnValue({ ...context, activeProfile: 'completeautomate' });
  rerender();
  expect(result.current).toMatchObject({ profile: 'completeautomate', label: 'Complete Automate' });
});

it('retains shared stories and exact profile matches without mutating the list', () => {
  const shared = { labels: ['feature:wiki'] };
  const selected = { labels: ['profile:vimalmenon', 'profile:admin'] };
  const absent = {};
  const noLabels = { labels: null };
  const other = { labels: ['profile:admin', 'profile:vimalmenon-extra'] };
  const stories = [shared, selected, absent, noLabels, other] as const;
  expect(filterStoriesForProfile(stories, 'vimalmenon')).toEqual([
    shared,
    selected,
    absent,
    noLabels,
  ]);
  const unfiltered = filterStoriesForProfile(stories, ' ');
  expect(unfiltered).toEqual(stories);
  expect(unfiltered).not.toBe(stories);
});

it('matches feature names or keys and distinguishes absent scope from unmatched scope', () => {
  const scope = {
    profile: profile.name,
    label: profile.label,
    profiles: [profile],
    loading: false,
    error: null,
    notice: null,
  };
  const po = { name: 'Product Owner', key: 'product-owner' };
  const blog = { name: 'Writing', key: 'blog-writer' };
  const wiki = { name: 'Wiki', key: 'wiki' };
  expect(profileFeatureSet(scope)).toEqual(new Set(['product owner', 'blog']));
  expect(filterFeaturesForProfile([po, blog, wiki], scope)).toEqual([po, blog]);
  expect(filterFeaturesForProfile([wiki], scope)).toEqual([]);
  expect(filterFeaturesForProfile([wiki], { ...scope, profiles: [] })).toEqual([wiki]);
  expect(
    filterFeaturesForProfile([wiki], {
      ...scope,
      profiles: [{ ...profile, in_scope: ['route:/wiki'] }],
    })
  ).toEqual([]);
});
