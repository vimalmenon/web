import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { ProfileScopeNotice } from './ProfileScopeNotice';

afterEach(cleanup);

it.each([
  ['scoped', 'Additional detail.'],
  ['all-profile', 'All-profile totals — this view cannot filter by profile yet.'],
  ['fallback', 'Profile filter unavailable — showing all-profile totals. Additional detail.'],
] as const)('announces the %s scope and wraps profile text', (mode, text) => {
  render(<ProfileScopeNotice mode={mode} profile="vimalmenon" note="Additional detail." />);
  const status = screen.getByRole('status');
  expect(status.getAttribute('data-profile-scope')).toBe(mode);
  expect(status.classList).toContain('flex-wrap');
  const badge = screen.getByText('Showing Vimal Menon');
  expect(badge.classList).toContain('wrap-anywhere');
  expect(screen.getByText(text)).toBeTruthy();
});

it('uses the supplied profile label instead of the canonical fallback', () => {
  render(<ProfileScopeNotice mode="scoped" profile="admin" label="Operations" />);
  expect(screen.getByRole('status').textContent).toBe('Showing Operations');
});
