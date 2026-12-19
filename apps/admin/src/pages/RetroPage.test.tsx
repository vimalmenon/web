import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { ProductOwnerDataProvider } from '../context/ProductOwnerDataContext';
import { getBacklog, type BacklogItem } from '../lib/helios';
import RetroPage from './RetroPage';

vi.mock('../lib/helios', () => ({
  getBacklog: vi.fn(),
  getAllStorySpecs: vi.fn().mockResolvedValue([]),
}));

const retroStory: BacklogItem = {
  identifier: 'COM-2747',
  title: 'Retro — 2026-12-19',
  state: 'Done',
  priority: 3,
  labels: ['retro:daily'],
  created_at: '2026-12-19T03:00:56.576012+00:00',
  assignee: null,
  parent: null,
  url: null,
  description: `## Metrics
- Groomed: 1
- Completed: 72
- QA summary: Passed: 1

## What went well
- COM-2746: QA pass by elara — Verify focused test suite and coverage threshold

## What went wrong
- COM-2745: Build timed out`,
};

function renderPage() {
  render(
    <MemoryRouter>
      <ProductOwnerDataProvider>
        <RetroPage />
      </ProductOwnerDataProvider>
    </MemoryRouter>
  );
}

beforeEach(() => vi.clearAllMocks());
afterEach(cleanup);

describe('RetroPage', () => {
  it('renders a retro with metrics and bullets', async () => {
    vi.mocked(getBacklog).mockResolvedValue([retroStory]);
    renderPage();

    await waitFor(() => expect(screen.getByText('2026-12-19')).toBeTruthy());
    expect(screen.getByRole('link', { name: '2026-12-19' }).getAttribute('href')).toBe(
      '/stories/COM-2747'
    );
    expect(screen.getByText('72')).toBeTruthy();
    expect(screen.getByText('Passed: 1')).toBeTruthy();
    expect(screen.getByText(/QA pass by elara/)).toBeTruthy();
    expect(screen.getByText(/Build timed out/)).toBeTruthy();
  });

  it('shows the empty state', async () => {
    vi.mocked(getBacklog).mockResolvedValue([]);
    renderPage();

    await waitFor(() => expect(screen.getByText('No daily retrospectives yet.')).toBeTruthy());
  });

  it('shows the error state', async () => {
    vi.mocked(getBacklog).mockRejectedValue(new Error('boom'));
    renderPage();

    await waitFor(() =>
      expect(screen.getByText('Could not reach the product-owner backend.')).toBeTruthy()
    );
  });
});
