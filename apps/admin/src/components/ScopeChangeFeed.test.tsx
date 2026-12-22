import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import ScopeChangeFeed from './ScopeChangeFeed';
import { getScopeAuditEvents, type ScopeAuditEvent } from '../lib/oracle';

vi.mock('../lib/oracle', () => ({
  getScopeAuditEvents: vi.fn(),
}));

const events: ScopeAuditEvent[] = [
  {
    id: 'event-1',
    actor: 'alice',
    reason: 'Updated platform boundaries',
    from_version: 1,
    to_version: 2,
    changed_at: '2026-12-14T06:00:00Z',
    scope_text_changed: true,
    in_scope: { added: ['admin'], removed: ['legacy'] },
    out_of_scope: { added: ['billing'], removed: [] },
  },
  {
    id: 'event-2',
    actor: 'bob',
    reason: '',
    from_version: 2,
    to_version: 3,
    changed_at: null,
    scope_text_changed: false,
    in_scope: { added: [], removed: [] },
    out_of_scope: { added: [], removed: ['support'] },
  },
];

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(cleanup);

describe('ScopeChangeFeed', () => {
  it('shows loading then renders fetched events', async () => {
    let resolveEvents: (value: ScopeAuditEvent[]) => void = () => undefined;

    vi.mocked(getScopeAuditEvents).mockReturnValue(
      new Promise((resolve) => {
        resolveEvents = resolve;
      })
    );

    render(<ScopeChangeFeed />);

    expect(screen.getByText('Loading')).toBeTruthy();

    resolveEvents(events);

    expect(await screen.findByText('alice')).toBeTruthy();
    expect(screen.getAllByText('v1 → v2').length).toBe(1);
    expect(screen.getByText('+ admin')).toBeTruthy();
    expect(screen.getByText('− legacy')).toBeTruthy();
    expect(screen.getByText('Updated platform boundaries')).toBeTruthy();
    expect(screen.getByText('bob')).toBeTruthy();
    expect(screen.getByText('out − support')).toBeTruthy();
    expect(screen.getByText('Unknown time')).toBeTruthy();
    expect(screen.queryByText('Reasonless event')).toBe(null);
  });

  it('renders the empty note', async () => {
    vi.mocked(getScopeAuditEvents).mockResolvedValue([]);

    render(<ScopeChangeFeed />);

    expect(await screen.findByText('No scope changes recorded yet.')).toBeTruthy();
  });

  it('renders duplicate decisions alongside scope version changes', async () => {
    const duplicate: ScopeAuditEvent = {
      id: 'dup-1',
      event_type: 'duplicate_flag_resolution',
      action: 'dismissed',
      decision: 'dismissed',
      actor: 'carol',
      reason: 'Different products',
      request_id: 'scr-new',
      candidate_request_id: 'scr-old',
      merged_into: null,
      from_version: 0,
      to_version: 0,
      changed_at: '2026-12-22T00:00:00Z',
      scope_text_changed: false,
      in_scope: { added: [], removed: [] },
      out_of_scope: { added: [], removed: [] },
    };
    vi.mocked(getScopeAuditEvents).mockResolvedValue([
      duplicate,
      {
        ...duplicate,
        id: 'dup-2',
        action: 'merged',
        decision: 'merged',
        actor: 'dan',
        reason: 'Duplicate scope',
        merged_into: 'scr-old',
      },
      { ...events[0], event_type: 'scope_change', action: 'update' },
    ]);

    render(<ScopeChangeFeed />);

    expect(await screen.findByText('Duplicate flag dismissed')).toBeTruthy();
    expect(screen.getByText('Duplicate flag merged')).toBeTruthy();
    expect(screen.getByText('scr-new ↔ scr-old')).toBeTruthy();
    expect(screen.getByText(/merged into scr-old/)).toBeTruthy();
    expect(screen.getByText('carol')).toBeTruthy();
    expect(screen.getByText('dan')).toBeTruthy();
    expect(screen.getByText('Different products')).toBeTruthy();
    expect(screen.getByText('Duplicate scope')).toBeTruthy();
    expect(screen.queryByText('v0 → v0')).toBeNull();
    expect(screen.getByText('v1 → v2')).toBeTruthy();
    expect(screen.getByText('+ admin')).toBeTruthy();
  });

  it('renders an error and retries the request', async () => {
    vi.mocked(getScopeAuditEvents)
      .mockRejectedValueOnce(new Error('failed'))
      .mockResolvedValueOnce([]);

    render(<ScopeChangeFeed />);

    expect(await screen.findByText('Could not load scope change history.')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));

    await waitFor(() => expect(getScopeAuditEvents).toHaveBeenCalledTimes(2));
    expect(await screen.findByText('No scope changes recorded yet.')).toBeTruthy();
  });
});
