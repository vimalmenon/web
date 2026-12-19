import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

const getReleaseNotes = vi.fn();
vi.mock('../lib/helios', () => ({
  getReleaseNotes: (...args: unknown[]) => getReleaseNotes(...args),
}));

import ReleaseNotesPage from './ReleaseNotesPage';

afterEach(() => {
  cleanup();
  getReleaseNotes.mockReset();
});

describe('ReleaseNotesPage states', () => {
  it('shows a loading skeleton while fetching', () => {
    getReleaseNotes.mockReturnValue(new Promise(() => {}));
    render(<ReleaseNotesPage />);
    expect(screen.getByLabelText('Loading release notes')).toBeTruthy();
  });

  it('shows a clear empty state with guidance', async () => {
    getReleaseNotes.mockResolvedValue([]);
    render(<ReleaseNotesPage />);
    await waitFor(() =>
      expect(screen.getByText(/Merged pull requests will appear here/)).toBeTruthy()
    );
  });

  it('shows an error state with retry that recovers', async () => {
    getReleaseNotes.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce([
      {
        repo: 'web',
        number: 1,
        title: 'Recovered release',
        merged_at: '2026-12-18T00:00:00Z',
        html_url: 'https://example.com/pr/1',
      },
    ]);
    render(<ReleaseNotesPage />);
    await screen.findByText('Could not load release notes.');
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    await screen.findByText('Recovered release');
  });
});
