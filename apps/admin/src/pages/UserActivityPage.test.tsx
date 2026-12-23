import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import UserActivityPage from './UserActivityPage';
import { queryActivity } from '../lib/helios';
import type { ActivityQueryResult } from '../lib/helios';
import { chooseSelectOption } from '../test/select';

vi.mock('../lib/helios', () => ({
  queryActivity: vi.fn(),
}));

const result = (events: ActivityQueryResult['events']): ActivityQueryResult => ({
  events,
  query: 'activity query',
  total: events.length,
});

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(cleanup);

describe('UserActivityPage', () => {
  it('renders filters without results before search', () => {
    render(<UserActivityPage />);

    expect(screen.getByLabelText('User')).toBeTruthy();
    expect(screen.getByLabelText('Type')).toBeTruthy();
    expect(screen.getByLabelText('Page')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Search' })).toBeTruthy();
    expect(screen.queryByText('No activity events found.')).toBeNull();
  });

  it('searches with defaults and renders events', async () => {
    vi.mocked(queryActivity).mockResolvedValue(
      result([
        {
          type: 'page_view',
          page: '/dashboard',
          user: { email: 'user@example.com' },
          ts: 1_700_000_000_000_000_000,
        },
      ])
    );

    render(<UserActivityPage />);
    fireEvent.click(screen.getByRole('button', { name: 'Search' }));

    await screen.findByText('page_view');

    expect(queryActivity).toHaveBeenCalledWith({
      user: undefined,
      type: undefined,
      page: undefined,
      since_minutes: 60,
    });
    expect(screen.getByText('/dashboard')).toBeTruthy();
    expect(screen.getByText('user@example.com')).toBeTruthy();
  });

  it('shows the empty state', async () => {
    vi.mocked(queryActivity).mockResolvedValue(result([]));

    render(<UserActivityPage />);
    fireEvent.click(screen.getByRole('button', { name: 'Search' }));

    expect(await screen.findByText('No activity events found.')).toBeTruthy();
  });

  it('shows the error state', async () => {
    vi.mocked(queryActivity).mockRejectedValue(new Error('boom'));

    render(<UserActivityPage />);
    fireEvent.click(screen.getByRole('button', { name: 'Search' }));

    expect(await screen.findByText('Could not load activity.')).toBeTruthy();
  });

  it('passes changed filters to the query', async () => {
    vi.mocked(queryActivity).mockResolvedValue(result([]));

    render(<UserActivityPage />);
    fireEvent.change(screen.getByLabelText('User'), { target: { value: 'alice' } });
    await chooseSelectOption(screen.getByRole('combobox', { name: 'Type' }), 'interaction');
    fireEvent.click(screen.getByRole('button', { name: 'Search' }));

    await screen.findByText('No activity events found.');

    expect(queryActivity).toHaveBeenCalledWith({
      user: 'alice',
      type: 'interaction',
      page: undefined,
      since_minutes: 60,
    });
  });
});
