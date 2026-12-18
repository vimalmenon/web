import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LeadStageCounts } from './LeadStageCounts';
import { getLeadStageCounts } from '../lib/helios';

vi.mock('../lib/helios', () => ({ getLeadStageCounts: vi.fn() }));

beforeEach(() => {
  vi.mocked(getLeadStageCounts).mockReset();
});

afterEach(cleanup);

function expectStageCount(stage: string, count: number) {
  expect(within(screen.getByTestId(`lead-stage-${stage}`)).getByText(String(count))).toBeTruthy();
}

describe('LeadStageCounts', () => {
  it('renders mocked stage counts', async () => {
    vi.mocked(getLeadStageCounts).mockResolvedValue({
      counts: { discovery: 4, contacted: 2, qualified: 1, won: 1, not_interested: 0 },
      total: 8,
    });

    render(<LeadStageCounts />);

    expect(screen.getByRole('heading', { name: 'Lead Pipeline' })).toBeTruthy();
    await waitFor(() => expectStageCount('discovery', 4));
    expectStageCount('contacted', 2);
    expectStageCount('qualified', 1);
    expectStageCount('won', 1);
    expectStageCount('not_interested', 0);
    expect(screen.getByText('8 leads')).toBeTruthy();
  });

  it('reflects a moved lead stage after refresh', async () => {
    vi.mocked(getLeadStageCounts)
      .mockResolvedValueOnce({
        counts: { discovery: 3, contacted: 2, qualified: 1, won: 0, not_interested: 0 },
        total: 6,
      })
      .mockResolvedValueOnce({
        counts: { discovery: 2, contacted: 3, qualified: 1, won: 0, not_interested: 0 },
        total: 6,
      });

    render(<LeadStageCounts />);

    await waitFor(() => expectStageCount('contacted', 2));
    expectStageCount('discovery', 3);
    fireEvent.click(screen.getByRole('button', { name: /refresh lead stage counts/i }));
    await waitFor(() => {
      expectStageCount('contacted', 3);
      expectStageCount('discovery', 2);
    });
    expect(getLeadStageCounts).toHaveBeenCalledTimes(2);
  });

  it('shows an error when stage counts cannot be loaded', async () => {
    vi.mocked(getLeadStageCounts).mockRejectedValue(new Error('fetch failed'));

    render(<LeadStageCounts />);

    expect((await screen.findByRole('alert')).textContent).toContain(
      'Could not load lead stage counts.'
    );
  });
});
