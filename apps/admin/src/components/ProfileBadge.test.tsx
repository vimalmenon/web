import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import ProfileBadge from './ProfileBadge';
import { Badge } from './ui';

afterEach(cleanup);

it.each([
  ['admin', 'Admin'],
  ['completeautomate', 'Complete Automate'],
  ['vimalmenon', 'Vimal Menon'],
  ['custom-profile', 'custom-profile'],
])('shows the profile %s as text', (profile, label) => {
  render(<ProfileBadge profile={profile} />);
  expect(screen.getByText(label).classList).toContain('border-info');
});

it.each([undefined, null, ' '])(
  'shows an unassigned profile (%j) with a neutral tone',
  (profile) => {
    render(<ProfileBadge profile={profile} />);
    expect(screen.getByText('Unassigned').classList).toContain('border-border');
  }
);

it('uses the shared badge styling for a prefixed backend label', () => {
  render(
    <>
      <ProfileBadge
        profile="admin"
        profiles={[{ name: 'admin', label: 'Operations' }]}
        prefix="Active: "
        tone="success"
        size="sm"
        className="min-w-0"
      />
      <Badge tone="success" size="sm" wrap className="min-w-0">
        Reference badge
      </Badge>
    </>
  );
  const badge = screen.getByText('Active: Operations');
  expect(badge.className).toBe(screen.getByText('Reference badge').className);
  expect(badge.classList).toContain('wrap-anywhere');
});
