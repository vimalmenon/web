import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import PoOverviewPage from './PoOverviewPage';
import { getBacklog } from '../lib/helios';
import type { BacklogItem } from '../lib/helios';

vi.mock('../lib/helios', () => ({ getBacklog: vi.fn() }));

vi.mock('../lib/po', () => ({
  DONE_STATES: new Set(['Done', 'Canceled', 'Archived', 'Duplicate']),
  STATE_TONE: {},
  PRIORITY_TONE: {},
}));

const story = (title: string, state: string): BacklogItem => ({
  identifier: title,
  title,
  state,
  priority: null,
  assignee: null,
  parent: null,
  url: null,
  description: null,
  labels: [],
});

beforeAll(() => {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation((q) => ({
      matches: false,
      media: q,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
});

beforeEach(() => {
  vi.mocked(getBacklog).mockResolvedValue([
    story('Product Owner one', 'Done'),
    story('Product Owner backlog', 'Todo'),
  ]);
});

afterEach(cleanup);

describe('PoOverviewPage', () => {
  it('shows feature progress cards', async () => {
    render(
      <MemoryRouter>
        <PoOverviewPage />
      </MemoryRouter>
    );

    expect(await screen.findByText('1 of 2 complete')).toBeTruthy();
    expect(screen.getByText(/Product Owner/)).toBeTruthy();
    expect(screen.getAllByText('YouTube Script Writer').length).toBeGreaterThan(0);

    const progressbar = screen.getByRole('progressbar', { name: /Product Owner completion/ });
    expect(progressbar).toBeTruthy();
    expect(progressbar.getAttribute('aria-valuenow')).toBe('50');
  });

  it('shows the empty state for an empty backlog', async () => {
    vi.mocked(getBacklog).mockResolvedValue([]);

    render(
      <MemoryRouter>
        <PoOverviewPage />
      </MemoryRouter>
    );

    expect(await screen.findByText('No backlog items.')).toBeTruthy();
  });
});
