import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, expect, it, vi } from 'vitest';
import type { BacklogItem } from '../lib/helios';
import GroomingPage from './GroomingPage';

const state = {
  backlog: [] as BacklogItem[],
  loadingBacklog: false,
  backlogLoadError: false,
  error: false,
  refreshBacklog: vi.fn(),
};

vi.mock('../context/ProductOwnerDataContext', () => ({ useProductOwnerData: () => state }));

vi.mock('../lib/helios', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../lib/helios')>();
  return { ...actual, getGroomingStatus: vi.fn().mockResolvedValue(null) };
});

afterEach(cleanup);

it('shows the grooming empty state with the Grooming tab active', () => {
  render(
    <MemoryRouter initialEntries={['/stories/grooming']}>
      <GroomingPage />
    </MemoryRouter>
  );

  expect(screen.getByRole('heading', { level: 1, name: 'Grooming' })).toBeTruthy();
  expect(screen.getByText('No stories awaiting grooming right now.')).toBeTruthy();
  expect(screen.getByRole('link', { name: 'Grooming', current: 'page' })).toBeTruthy();
});
