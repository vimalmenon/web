import { useEffect, useRef, useState } from 'react';
import { DEFAULT_PROFILE_NAME, useActiveProfile } from '../lib/activeProfile';
import { profileLabel } from '../lib/profileLabels';
import ProfileBadge from './ProfileBadge';
import { Select } from './ui';

export function ActiveProfileSwitcher() {
  const { profiles, activeProfile, setActiveProfile, loading, error } = useActiveProfile();
  const options = profiles.map(({ name }) => ({
    value: name,
    label: profileLabel(name, profiles),
  }));
  const label = options.find(({ value }) => value === activeProfile)?.label;
  const [announcement, setAnnouncement] = useState('');
  const previousProfile = useRef('');

  useEffect(() => {
    if (loading || !label) return;
    if (previousProfile.current && previousProfile.current !== activeProfile) {
      setAnnouncement(`Active profile changed to ${label}.`);
    }
    previousProfile.current = activeProfile;
  }, [activeProfile, label, loading]);

  const empty = !loading && !error && profiles.length === 0;
  const placeholder = loading
    ? { value: '', label: 'Loading profiles…' }
    : empty
      ? { value: '', label: 'No profiles' }
      : error && profiles.length === 0
        ? { value: DEFAULT_PROFILE_NAME, label: profileLabel(DEFAULT_PROFILE_NAME) }
        : null;

  return (
    <div className="flex min-w-0 max-w-48 flex-1 flex-wrap items-center gap-x-2 gap-y-1 sm:max-w-none sm:flex-initial">
      <span className="sr-only text-xs text-muted xl:not-sr-only">Active profile</span>
      {loading && <span className="text-xs text-muted">Loading profiles…</span>}
      {empty && <span className="text-xs text-muted">No profiles available.</span>}
      <Select
        aria-label="Product profile"
        aria-busy={loading}
        className="min-h-11! w-full max-w-48 sm:w-auto"
        disabled={loading || profiles.length === 0}
        value={placeholder?.value ?? activeProfile}
        onChange={setActiveProfile}
        options={placeholder ? [placeholder] : options}
      />
      {!loading && (label || error) && (
        <ProfileBadge
          profile={label ? activeProfile : DEFAULT_PROFILE_NAME}
          profiles={profiles}
          prefix="Active: "
          tone="info"
          size="sm"
          className="min-w-0"
        />
      )}
      <span role="status" aria-live="polite" className="sr-only">
        {announcement}
      </span>
    </div>
  );
}
