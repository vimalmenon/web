import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { applySplitItems, fetchSplitPreview } from '../lib/api';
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
const applyMock = vi.mocked(applySplitItems);
beforeEach(() => {
  previewMock.mockReset();
  previewMock.mockResolvedValue([]);
  applyMock.mockReset();
  applyMock.mockResolvedValue({ created: ['COM-2'] });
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
  [1, 'sub-story', 'text-badge-neutral', 'border-border'],
  [5, 'sub-stories', 'text-badge-neutral', 'border-border'],
  [6, 'sub-stories', 'text-badge-warning', 'border-warning'],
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
        expect.arrayContaining(['shrink-0', 'text-badge-info', 'text-sm'])
      );
    }
  }
);

const firstItem = { title: 'First child', size: 'S', parent: 'COM-1', parent_group: 'Epic A' };
const secondItem = { title: 'Second child', size: 'M', parent: 'COM-1', parent_group: 'Epic B' };
const items = [firstItem, secondItem];

it('renders proposed titles, sizes, and parent grouping labels', async () => {
  previewMock.mockResolvedValue(items);
  const preview = renderPage();

  await preview.findByText('Proposed split: 2 sub-stories');
  const cards = preview.getAllByRole('listitem');
  expect(cards).toHaveLength(2);
  for (const [index, item] of items.entries()) {
    const card = within(cards[index]);
    expect(card.getByRole('heading', { level: 3, name: item.title })).toBeTruthy();
    expect(card.getByText(item.size)).toBeTruthy();
    expect(card.getByText(`Parent group: ${item.parent_group}`)).toBeTruthy();
  }
});

it('updates per-item accept/reject toggles and Accepted/Rejected badges', async () => {
  previewMock.mockResolvedValue([firstItem, { ...secondItem, parent_group: 'Epic A' }]);
  const preview = renderPage();

  await preview.findByText('Proposed split: 2 sub-stories');
  const [firstCard, secondCard] = preview.getAllByRole('listitem');
  const first = within(firstCard);
  const accept = first.getByRole('button', { name: 'Accept First child' });
  const reject = first.getByRole('button', { name: 'Reject First child' });
  expect(accept.getAttribute('aria-pressed')).toBe('true');
  expect(reject.getAttribute('aria-pressed')).toBe('false');
  expect(first.getByText('Accepted')).toBeTruthy();
  expect(first.queryByText('Rejected')).toBeNull();

  fireEvent.click(reject);
  expect(accept.getAttribute('aria-pressed')).toBe('false');
  expect(reject.getAttribute('aria-pressed')).toBe('true');
  expect(first.getByText('Rejected')).toBeTruthy();
  expect(first.queryByText('Accepted')).toBeNull();
  expect(within(secondCard).getByText('Accepted')).toBeTruthy();
  for (const toggle of [accept, reject]) {
    expect([...toggle.classList]).toEqual(expect.arrayContaining(['min-h-11', 'min-w-11']));
  }

  fireEvent.click(accept);
  expect(accept.getAttribute('aria-pressed')).toBe('true');
  expect(reject.getAttribute('aria-pressed')).toBe('false');
  expect(first.getByText('Accepted')).toBeTruthy();
  expect(first.queryByText('Rejected')).toBeNull();
});

it('Apply all invokes applySplitItems with all proposed items and announces result', async () => {
  previewMock.mockResolvedValue(items);
  const preview = renderPage();

  await preview.findByText('Proposed split: 2 sub-stories');
  fireEvent.click(preview.getByRole('button', { name: 'Apply all' }));

  await waitFor(() => expect(applyMock).toHaveBeenCalledTimes(1));
  expect(applyMock).toHaveBeenCalledWith(items);
  expect(
    await preview.findByText('Applied 1 sub-story - COM-2.', {
      selector: 'p[aria-live="polite"]',
    })
  ).toBeTruthy();
});

it('Apply selected invokes applySplitItems with only accepted items after rejection', async () => {
  previewMock.mockResolvedValue(items);
  const preview = renderPage();

  await preview.findByText('Proposed split: 2 sub-stories');
  fireEvent.click(preview.getByRole('button', { name: 'Reject Second child' }));
  fireEvent.click(preview.getByRole('button', { name: 'Apply selected' }));

  await waitFor(() => expect(applyMock).toHaveBeenCalledTimes(1));
  expect(applyMock).toHaveBeenCalledWith([firstItem]);
  expect(await preview.findByText('Applied 1 sub-story - COM-2.')).toBeTruthy();
});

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
