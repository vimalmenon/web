import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { listScopeChangeRequests, type ScopeChangeRequestRecord } from '../lib/oracle';
import { ScopeChangeSlaPanel } from './ScopeChangeSlaPanel';

vi.mock('../lib/oracle', () => ({ listScopeChangeRequests: vi.fn() }));

const closed: ScopeChangeRequestRecord = {
  id: 'closed-request',
  status: 'Approved',
  sla_status: 'closed',
  requested_by: 'owner',
  requested_at: null,
  note: '',
  base_version: 1,
  proposed_scope_text: '',
  proposed_in_scope: [],
  proposed_out_of_scope: [],
  reviewer: 'reviewer',
  reviewed_at: null,
  review_note: null,
  applied_version: 2,
};
const renderPanel = () =>
  render(
    <MemoryRouter>
      <ScopeChangeSlaPanel />
    </MemoryRouter>
  );

beforeEach(() => vi.mocked(listScopeChangeRequests).mockReset());
afterEach(cleanup);

describe('ScopeChangeSlaPanel', () => {
  it('shows a loading state, the Oracle link, and an empty response', async () => {
    vi.mocked(listScopeChangeRequests).mockResolvedValue([]);
    renderPanel();

    expect(screen.getByRole('status', { name: 'Loading scope change requests' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Review in Oracle' }).getAttribute('href')).toBe(
      '/team/oracle'
    );
    expect(await screen.findByText('No scope change requests yet.')).toBeTruthy();
  });

  it('retries after an error', async () => {
    vi.mocked(listScopeChangeRequests)
      .mockRejectedValueOnce(new Error('unavailable'))
      .mockResolvedValueOnce([]);
    renderPanel();

    const error = await screen.findByRole('alert');
    expect(within(error).getByText('Could not load scope change requests.')).toBeTruthy();
    fireEvent.click(within(error).getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('No scope change requests yet.')).toBeTruthy();
    expect(listScopeChangeRequests).toHaveBeenCalledTimes(2);
  });

  it('separates overdue and on-track requests and only counts closed requests in the total', async () => {
    const due = new Date(Date.now() + 86_400_000).toISOString();
    vi.mocked(listScopeChangeRequests).mockResolvedValue([
      closed,
      {
        ...closed,
        id: 'overdue-request',
        status: 'pending',
        overdue: true,
        time_in_state_seconds: 26 * 3600,
        seconds_overdue: 8100,
      },
      {
        ...closed,
        id: 'on-track-request',
        status: 'Under Review',
        sla_status: 'on_track',
        sla_due_at: due,
        time_in_state_seconds: 2700,
      },
    ]);
    renderPanel();

    expect(await screen.findByText('1 overdue — escalation required')).toBeTruthy();
    expect(screen.getByText('2 active · 3 total')).toBeTruthy();
    const overdue = within(screen.getByRole('region', { name: 'Overdue scope change requests' }));
    expect(overdue.getByText('overdue-request')).toBeTruthy();
    expect(overdue.getByText('Submitted')).toBeTruthy();
    expect(overdue.getByText('Escalation')).toBeTruthy();
    expect(overdue.getByText('Overdue by 2h 15m')).toBeTruthy();
    expect(overdue.getByText('Time in state 1d 2h')).toBeTruthy();
    const active = within(screen.getByRole('region', { name: 'Active scope change requests' }));
    expect(active.getByText('On track')).toBeTruthy();
    expect(active.getByText('Time in state 45m')).toBeTruthy();
    expect(active.getByText(/SLA due/).querySelector('time')?.dateTime).toBe(due);
    expect(active.getAllByRole('listitem')).toHaveLength(1);
    expect(screen.queryByText('closed-request')).toBeNull();
  });

  it('shows time in state when an escalation has no known time overdue', async () => {
    vi.mocked(listScopeChangeRequests).mockResolvedValue([
      { ...closed, status: 'Submitted', escalation_flag: true, time_in_state_seconds: 3600 },
    ]);
    renderPanel();

    expect(await screen.findByText('Escalation')).toBeTruthy();
    expect(screen.getByText('Time in state 1h')).toBeTruthy();
    expect(screen.queryByText(/Overdue by/)).toBeNull();
    expect(screen.queryByRole('region', { name: 'Active scope change requests' })).toBeNull();
    expect(screen.queryByText('No active scope change requests.')).toBeNull();
  });

  it('shows the no-active state when all requests are closed', async () => {
    vi.mocked(listScopeChangeRequests).mockResolvedValue([closed]);
    renderPanel();

    expect(await screen.findByText('No active scope change requests.')).toBeTruthy();
    expect(screen.getByText('No overdue scope changes')).toBeTruthy();
    expect(screen.getByText('0 active · 1 total')).toBeTruthy();
  });
});
