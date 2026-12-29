import '@testing-library/jest-dom/vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { getBacklog, type BacklogItem } from '../lib/helios';
import Epics from './Epics';

vi.mock('../lib/helios', () => ({ getBacklog: vi.fn() }));

const originalMatchMedia = window.matchMedia;

beforeEach(() => {
  vi.mocked(getBacklog).mockReset();
  window.matchMedia = vi.fn().mockReturnValue({
    matches: true,
    media: '(max-width: 639px)',
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }) as unknown as typeof window.matchMedia;
});

afterEach(() => {
  cleanup();
  window.matchMedia = originalMatchMedia;
});

const fixtures: BacklogItem[] = [
  {
    identifier: 'COM-1',
    title: 'Mobile epic',
    state: 'In Progress',
    priority: 1,
    assignee: null,
    parent: null,
    url: null,
    description: null,
    labels: [],
  },
  {
    identifier: 'COM-2',
    title: 'Child story',
    state: 'Todo',
    priority: 2,
    assignee: null,
    parent: 'COM-1',
    url: null,
    description: null,
    labels: [],
  },
];

it('opens filters in a bottom sheet on mobile and closes with Done', async () => {
  const user = userEvent.setup();
  vi.mocked(getBacklog).mockResolvedValueOnce(fixtures);
  render(
    <MemoryRouter initialEntries={['/stories/epics']}>
      <Epics />
    </MemoryRouter>
  );
  await screen.findByRole('button', { name: /^COM-1:/ });

  await user.click(screen.getByRole('button', { name: /^Filters/ }));
  const dialog = await screen.findByRole('dialog', { name: 'Epic filters' });
  expect(dialog).toHaveClass('inset-x-0', 'bottom-0');
  expect(within(dialog).getByRole('combobox', { name: 'State' })).toBeInTheDocument();
  expect(within(dialog).getByRole('combobox', { name: 'Date range' })).toBeInTheDocument();

  await user.click(within(dialog).getByRole('button', { name: 'Done' }));
  expect(screen.queryByRole('dialog', { name: 'Epic filters' })).not.toBeInTheDocument();
});
