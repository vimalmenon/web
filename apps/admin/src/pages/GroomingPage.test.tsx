import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { fetchSplitPreview } from '../lib/api';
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

vi.mock('../lib/api', () => ({ applySplitItems: vi.fn(), fetchSplitPreview: vi.fn() }));

vi.mock('../lib/helios', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../lib/helios')>();
  return {
    ...actual,
    getGroomingStatus: vi.fn().mockResolvedValue({ promoted: 1, flagged: 0, split: 0 }),
  };
});

const previewMock = vi.mocked(fetchSplitPreview);
beforeEach(() => {
  previewMock.mockReset();
  previewMock.mockResolvedValue([]);
});
afterEach(cleanup);

function renderPage() {
  render(
    <MemoryRouter initialEntries={['/stories/grooming']}>
      <GroomingPage />
    </MemoryRouter>
  );
  return within(screen.getByRole('region', { name: 'Proposed split preview' }));
}

it('shows the grooming empty state with the Grooming tab active', async () => {
  const preview = renderPage();

  expect(screen.getByRole('heading', { level: 1, name: 'Grooming' })).toBeTruthy();
  expect(screen.getByText('No stories awaiting grooming right now.')).toBeTruthy();
  expect(screen.getByRole('link', { name: 'Grooming', current: 'page' })).toBeTruthy();
  expect((await preview.findByRole('status', { name: '' })).textContent).toBe(
    'No proposed splits right now.'
  );
  expect(preview.getByText('Proposed split: 0 sub-stories')).toBeTruthy();
});

it('shows three skeleton rows while the split preview is pending', async () => {
  previewMock.mockReturnValue(new Promise(() => {}));
  const preview = renderPage();

  const skeleton = preview.getByRole('status', { name: 'Loading split preview' });
  expect(skeleton.querySelectorAll('[aria-hidden="true"]')).toHaveLength(3);
  await screen.findByRole('region', { name: 'Latest grooming pass summary' });
});

const proposedItems = Array.from({ length: 6 }, (_, index) => ({
  title: `ProposedSubStoryWithALongUnbrokenTitle${index}`,
  size: index % 2 === 0 ? 'S' : 'M',
  parent: `COM-${index}`,
  parent_group: `Group ${index}`,
}));

it.each([
  [1, 'sub-story', 'text-muted', 'border-border'],
  [5, 'sub-stories', 'text-muted', 'border-border'],
  [6, 'sub-stories', 'text-warning', 'border-warning'],
])(
  'renders %i proposed splits with the expected count tone and layout',
  async (count, noun, text, border) => {
    const items = proposedItems.slice(0, count);
    previewMock.mockResolvedValue(items);
    const preview = renderPage();

    const summary = await preview.findByText(`Proposed split: ${count} ${noun}`);
    expect(summary.classList.contains(text)).toBe(true);
    expect(summary.classList.contains(border)).toBe(true);
    const list = preview.getByRole('list');
    expect(list.className).toBe('grid grid-cols-1 gap-3');
    const cards = within(list).getAllByRole('listitem');
    expect(cards).toHaveLength(items.length);
    for (const [index, item] of items.entries()) {
      const card = cards[index];
      const row = within(card);
      const title = row.getByRole('heading', { name: item.title });
      const badge = row.getByText(item.size);
      const group = row.getByText(`Parent group: ${item.parent_group}`);
      for (const element of [card, title, group]) {
        expect([...element.classList]).toEqual(expect.arrayContaining(['min-w-0', 'break-words']));
      }
      expect([...title.classList]).toEqual(expect.arrayContaining(['flex-1', 'wrap-anywhere']));
      expect([...badge.classList]).toEqual(
        expect.arrayContaining(['shrink-0', 'text-info', 'text-sm'])
      );
    }
  }
);

it('shows an alert on preview failure and reloads on Retry', async () => {
  previewMock
    .mockRejectedValueOnce(new Error('preview failed'))
    .mockResolvedValueOnce(proposedItems);
  const preview = renderPage();

  const alert = within(await screen.findByRole('alert'));
  expect(alert.getByText('Could not load split preview.')).toBeTruthy();
  fireEvent.click(alert.getByRole('button', { name: 'Retry' }));

  expect(await preview.findByText('Proposed split: 6 sub-stories')).toBeTruthy();
  expect(preview.queryByRole('alert')).toBeNull();
  expect(previewMock).toHaveBeenCalledTimes(2);
});
