import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import ScopeProfileTimeline from './ScopeProfileTimeline';
import { getProfileTimeline } from '../lib/oracle';

vi.mock('../lib/oracle', () => ({
  getProfileTimeline: vi.fn(),
}));

const profile = {
  name: 'admin',
  label: 'Admin',
  scope_text: '',
  in_scope: [],
  out_of_scope: [],
  created_at: null,
  updated_at: null,
};

const events = [
  {
    id: 'activation-1',
    profile: 'admin',
    action: 'activate',
    kind: 'activation',
    actor: 'activate:admin',
    timestamp: '2026-12-15T10:00:00Z',
    summary: 'Activated profile',
    reason: 'Approved for release',
    from_version: 1,
    to_version: 2,
    scope_text_changed: true,
    audit_ref: 'audit-1',
  },
  {
    id: 'edit-1',
    profile: 'admin',
    action: 'edit',
    kind: 'edit',
    actor: 'owner',
    timestamp: '2026-12-14T10:00:00Z',
    summary: 'Edited profile',
    reason: '',
    from_version: 0,
    to_version: 0,
    scope_text_changed: false,
    audit_ref: null,
  },
  {
    id: 'rollback-1',
    profile: 'admin',
    action: 'rollback',
    kind: 'rollback',
    actor: 'owner',
    timestamp: null,
    summary: 'Rolled back profile',
    reason: 'Reverted risky change',
    from_version: 3,
    to_version: 2,
    scope_text_changed: true,
    audit_ref: null,
  },
  {
    id: 'approval-1',
    profile: 'admin',
    action: 'approve',
    kind: 'approval',
    actor: 'reviewer',
    timestamp: '2026-12-13T10:00:00Z',
    summary: 'Approved profile',
    reason: '',
    from_version: 0,
    to_version: 4,
    scope_text_changed: false,
    audit_ref: null,
  },
  {
    id: 'creation-1',
    profile: 'admin',
    action: 'create',
    kind: 'creation',
    actor: 'owner',
    timestamp: '2026-12-12T10:00:00Z',
    summary: 'Created profile',
    reason: '',
    from_version: 0,
    to_version: 1,
    scope_text_changed: true,
    audit_ref: null,
  },
];

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getProfileTimeline).mockResolvedValue(events);
});

afterEach(cleanup);

describe('ScopeProfileTimeline', () => {
  it('renders profile history in the returned newest-first order', async () => {
    render(<ScopeProfileTimeline profile={profile} />);

    expect(await screen.findByRole('heading', { name: 'Change history — Admin' })).toBeTruthy();
    expect(screen.getByRole('region', { name: 'Change history — Admin' })).toBeTruthy();
    expect(screen.getByRole('list', { name: 'Change history events' })).toBeTruthy();
    for (const label of ['Activation', 'Edit', 'Rollback', 'Approval', 'Created']) {
      expect(screen.getByText(label)).toBeTruthy();
    }
    expect(screen.getByText('activate:admin')).toBeTruthy();
    expect(screen.getByText('Approved for release')).toBeTruthy();
    expect(screen.getByText('v1 → v2')).toBeTruthy();
    expect(screen.getByText('v4')).toBeTruthy();
    expect(screen.getByText('Unknown time')).toBeTruthy();
    expect(screen.getByText('Activated profile')).toBeTruthy();
    expect(screen.getByText('Reverted risky change')).toBeTruthy();
    expect(screen.getAllByRole('link')).toHaveLength(6);
    for (const link of screen.getAllByRole('link')) {
      expect(link.classList.contains('min-h-11')).toBe(true);
    }
    expect(screen.getByRole('link', { name: 'View audit log' }).getAttribute('href')).toBe(
      '#scope-audit-log'
    );
    expect(
      screen.getByRole('link', { name: 'View audit log entry activation-1' }).getAttribute('href')
    ).toBe('#scope-audit-log');
    expect(screen.getByRole('list').textContent?.indexOf('Activated profile')).toBeLessThan(
      screen.getByRole('list').textContent?.indexOf('Edited profile') ?? 0
    );
    expect(
      screen.getByRole('link', { name: 'View audit log entry activation-1' }).getAttribute('href')
    ).toBe('#scope-audit-log');
    expect(screen.getAllByText(/2026/).length).toBeGreaterThan(0);
    expect(screen.queryByRole('textbox')).toBeNull();
  });

  it('renders empty state', async () => {
    vi.mocked(getProfileTimeline).mockResolvedValue([]);

    render(<ScopeProfileTimeline profile={profile} />);

    expect(await screen.findByText('No change history for this profile yet.')).toBeTruthy();
  });

  it('supports retry after an error', async () => {
    vi.mocked(getProfileTimeline)
      .mockRejectedValueOnce(new Error('unavailable'))
      .mockResolvedValueOnce([]);

    render(<ScopeProfileTimeline profile={profile} />);

    expect(await screen.findByText('Could not load change history.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('No change history for this profile yet.')).toBeTruthy();
    expect(getProfileTimeline).toHaveBeenCalledTimes(2);
  });

  it('calls onClose', async () => {
    const onClose = vi.fn();
    render(<ScopeProfileTimeline profile={profile} onClose={onClose} />);

    await screen.findByRole('heading', { name: 'Change history — Admin' });
    fireEvent.click(screen.getByRole('button', { name: 'Close history' }));
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('refetches when the profile changes', async () => {
    const { rerender } = render(<ScopeProfileTimeline profile={profile} />);
    await screen.findByRole('heading', { name: 'Change history — Admin' });

    const nextProfile = { ...profile, name: 'work-copy', label: 'Work Copy' };
    rerender(<ScopeProfileTimeline profile={nextProfile} />);

    await waitFor(() => expect(getProfileTimeline).toHaveBeenLastCalledWith('work-copy'));
  });

  it('announces loading with an accessible status label', () => {
    vi.mocked(getProfileTimeline).mockReturnValue(new Promise(() => {}));
    render(<ScopeProfileTimeline profile={profile} />);
    expect(screen.getByRole('status', { name: 'Loading change history' })).toBeTruthy();
  });

  it('keeps interactive controls keyboard reachable with visible focus styles', async () => {
    const onClose = vi.fn();
    render(<ScopeProfileTimeline profile={profile} onClose={onClose} />);
    await screen.findByRole('heading', { name: 'Change history — Admin' });

    const links = screen.getAllByRole('link');
    const close = screen.getByRole('button', { name: 'Close history' });
    for (const control of [...links, close]) {
      expect(control.getAttribute('tabindex')).not.toBe('-1');
      expect(control.className).toMatch(/focus-visible:(outline|ring)-2/);
    }
    expect(close.className).toContain('focus-visible:ring-2');
    expect(close.getAttribute('type')).toBe('button');
  });
});
