import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { askSophiaLogs, queryLogs } from '../lib/helios';
import LogExplorerPage from './LogExplorerPage';

vi.mock('../lib/helios', () => ({
  askSophiaLogs: vi.fn(),
  queryLogs: vi.fn(),
}));

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(cleanup);

describe('LogExplorerPage', () => {
  it('shows the initial empty state without querying', () => {
    render(<LogExplorerPage />);

    expect(screen.getByText('Run a search or tail the latest logs to see results.')).toBeTruthy();
    expect(queryLogs).not.toHaveBeenCalled();
  });

  it('shows loading while searching', () => {
    vi.mocked(queryLogs).mockReturnValue(new Promise(() => {}));
    render(<LogExplorerPage />);
    fireEvent.click(screen.getByRole('button', { name: 'Search' }));

    expect(screen.getByText('Loading')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Searching…' }).hasAttribute('disabled')).toBe(true);
  });

  it('renders successful search results', async () => {
    vi.mocked(queryLogs).mockResolvedValue({
      entries: [{ ts: 1700000000000000, line: 'error timeout', app: 'hestia' }],
      query: 'service:hestia',
    });
    render(<LogExplorerPage />);
    fireEvent.click(screen.getByRole('button', { name: 'Search' }));

    expect(await screen.findByText(/1\s*line/)).toBeTruthy();
    expect(screen.getByText('service:hestia')).toBeTruthy();
    expect(screen.getByText('error timeout')).toBeTruthy();
    expect(screen.getByText('hestia')).toBeTruthy();
    expect(screen.queryByText('No matching log lines.')).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('renders an empty result', async () => {
    vi.mocked(queryLogs).mockResolvedValue({
      entries: [],
      query: 'service:hestia text:nothing',
    });
    render(<LogExplorerPage />);
    fireEvent.click(screen.getByRole('button', { name: 'Search' }));

    expect(await screen.findByText(/0\s*line\s*s/)).toBeTruthy();
    expect(screen.getByText('No matching log lines.')).toBeTruthy();
  });

  it('retries a failed search', async () => {
    vi.mocked(queryLogs)
      .mockRejectedValueOnce(new Error('boom'))
      .mockResolvedValueOnce({
        entries: [{ ts: 1700000000000000, line: 'recovered', app: 'hestia' }],
        query: 'x',
      });
    render(<LogExplorerPage />);
    fireEvent.click(screen.getByRole('button', { name: 'Search' }));

    expect((await screen.findByRole('alert')).textContent).toContain('Could not query logs.');
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));

    await waitFor(() => {
      expect(screen.getByText('recovered')).toBeTruthy();
      expect(screen.queryByRole('alert')).toBeNull();
    });
  });

  it('tails the latest logs for 15 minutes', async () => {
    vi.mocked(queryLogs).mockResolvedValue({ entries: [], query: '' });
    render(<LogExplorerPage />);
    fireEvent.click(screen.getByRole('button', { name: 'Tail latest' }));

    await waitFor(() => {
      expect(queryLogs).toHaveBeenCalledWith({
        service: undefined,
        text: undefined,
        since_minutes: 15,
      });
    });
  });

  it('asks Sophia and retries an AI failure', async () => {
    vi.mocked(askSophiaLogs)
      .mockResolvedValueOnce({ answer: 'Looks like timeouts', sources: [], actions: [] })
      .mockRejectedValueOnce(new Error('boom'))
      .mockResolvedValueOnce({ answer: 'Recovered answer', sources: [], actions: [] });
    render(<LogExplorerPage />);
    fireEvent.change(screen.getByLabelText('Search'), { target: { value: 'timeout' } });
    fireEvent.click(screen.getByRole('button', { name: 'Ask Sophia' }));

    expect(await screen.findByText("Sophia's read")).toBeTruthy();
    expect(screen.getByText('Looks like timeouts')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Ask Sophia' }));
    expect((await screen.findByRole('alert')).textContent).toContain(
      'Sophia could not answer that right now.'
    );
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));

    await waitFor(() => {
      expect(screen.getByText('Recovered answer')).toBeTruthy();
      expect(screen.queryByRole('alert')).toBeNull();
    });
  });
});
