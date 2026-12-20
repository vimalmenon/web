import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { BacklogItem } from '../lib/helios';

const getGroomingStatus = vi.fn();

const state = {
  backlog: [] as BacklogItem[],
  loadingBacklog: false,
  backlogLoadError: false,
  error: false,
  refreshBacklog: vi.fn(),
};

vi.mock('../context/ProductOwnerDataContext', () => ({ useProductOwnerData: () => state }));

vi.mock('../lib/api', () => ({
  applySplitItems: vi.fn(),
  fetchSplitPreview: vi.fn().mockResolvedValue([]),
}));

vi.mock('../lib/helios', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../lib/helios')>();
  return { ...actual, getGroomingStatus: (...args: unknown[]) => getGroomingStatus(...args) };
});

import GroomingPage from './GroomingPage';

afterEach(() => {
  cleanup();
  getGroomingStatus.mockReset();
});

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/stories/grooming']}>
      <GroomingPage />
    </MemoryRouter>
  );
}

describe('GroomingPage status summary', () => {
  it('shows a loading Skeleton while status is loading', () => {
    getGroomingStatus.mockReturnValue(new Promise(() => {}));
    renderPage();
    expect(screen.getByLabelText('Loading latest grooming pass summary')).toBeTruthy();
  });

  it('displays promoted, flagged, and split counts from the status endpoint', async () => {
    getGroomingStatus.mockResolvedValue({ promoted: 4, flagged: 2, split: 1 });
    renderPage();
    await waitFor(() => expect(screen.getByText('4')).toBeTruthy());
    expect(screen.getByText('2')).toBeTruthy();
    expect(screen.getByText('1')).toBeTruthy();
    expect(screen.getByText('Promoted')).toBeTruthy();
    expect(screen.getByText('Flagged')).toBeTruthy();
    expect(screen.getByText('Split')).toBeTruthy();
  });

  it('shows ErrorNote and an explicit follow-up note on endpoint failure', async () => {
    getGroomingStatus.mockRejectedValue(new Error('status 502'));
    renderPage();
    await waitFor(() => expect(screen.getByRole('alert')).toBeTruthy());
    expect(screen.getByText(/Follow-up:/)).toBeTruthy();
    expect(screen.getByText('No stories awaiting grooming right now.')).toBeTruthy();
  });

  it('shows an explicit follow-up note when no status summary is present', async () => {
    getGroomingStatus.mockResolvedValue(null);
    renderPage();
    await waitFor(() => expect(screen.getByText(/no pass reported yet/)).toBeTruthy());
    expect(screen.getByText(/Follow-up:/)).toBeTruthy();
  });
});
