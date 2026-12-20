import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { applySplitItems, fetchSplitPreview, SplitApplyResponse } from '../lib/api';
import GroomingPage from './GroomingPage';

const { applyMock, previewMock } = vi.hoisted(() => ({
  applyMock: vi.fn<typeof applySplitItems>(),
  previewMock: vi.fn<typeof fetchSplitPreview>(),
}));

vi.mock('../lib/api', () => ({ applySplitItems: applyMock, fetchSplitPreview: previewMock }));

const state = {
  backlog: [],
  loadingBacklog: false,
  backlogLoadError: false,
  refreshBacklog: vi.fn(),
};
vi.mock('../context/ProductOwnerDataContext', () => ({ useProductOwnerData: () => state }));

vi.mock('../lib/helios', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../lib/helios')>();
  return {
    ...actual,
    getGroomingStatus: vi.fn().mockResolvedValue({ promoted: 1, flagged: 0, split: 0 }),
  };
});

const items = [
  { title: 'First child', size: 'S', parent: 'COM-1', parent_group: 'Epic A' },
  { title: 'Second child', size: 'M', parent: 'COM-1', parent_group: 'Epic A' },
];
const liveRegion = 'p[aria-live="polite"]';

beforeEach(() => {
  previewMock.mockReset().mockResolvedValue(items);
  applyMock.mockReset();
});
afterEach(cleanup);

async function renderPreview() {
  render(
    <MemoryRouter initialEntries={['/stories/grooming']}>
      <GroomingPage />
    </MemoryRouter>
  );
  const preview = await screen.findByRole('region', { name: 'Proposed split preview' });
  await within(preview).findByRole('button', { name: 'Apply all' });
  return preview;
}

function expectDecisionBadge(card: ReturnType<typeof within>, label: 'Accepted' | 'Rejected') {
  const badge = card.getByText(label);
  expect(badge.textContent).toBe(label);
  expect(badge.tagName).toBe('SPAN');
  expect(badge.classList.contains('rounded-full')).toBe(true);
}

it('renders accept/reject toggle buttons with aria-labels, 44px targets, and an Accepted text Badge by default', async () => {
  const preview = within(await renderPreview());
  const cards = preview.getAllByRole('listitem');
  expect(cards).toHaveLength(items.length);
  for (const [index, item] of items.entries()) {
    const card = within(cards[index]);
    expectDecisionBadge(card, 'Accepted');
    for (const [action, pressed] of [
      ['Accept', 'true'],
      ['Reject', 'false'],
    ]) {
      const toggle = card.getByRole('button', { name: `${action} ${item.title}` });
      expect(toggle.getAttribute('aria-label')).toBe(`${action} ${item.title}`);
      expect(toggle.getAttribute('aria-pressed')).toBe(pressed);
      expect([...toggle.classList]).toEqual(expect.arrayContaining(['min-h-11', 'min-w-11']));
    }
  }

  const first = within(cards[0]);
  const accept = first.getByRole('button', { name: 'Accept First child' });
  const reject = first.getByRole('button', { name: 'Reject First child' });
  fireEvent.click(reject);
  expectDecisionBadge(first, 'Rejected');
  expectDecisionBadge(within(cards[1]), 'Accepted');
  expect(accept.getAttribute('aria-pressed')).toBe('false');
  expect(reject.getAttribute('aria-pressed')).toBe('true');
  fireEvent.click(accept);
  expectDecisionBadge(first, 'Accepted');
  expect(applyMock).not.toHaveBeenCalled();
});

it('applies only accepted items for Apply selected and all proposed items for Apply all', async () => {
  applyMock.mockResolvedValue({ parent: 'COM-1', created: ['COM-2'], existing: [] });
  const region = await renderPreview();
  const preview = within(region);
  const announcement = region.querySelector(liveRegion);
  expect(announcement?.textContent).toBe('');
  expect(announcement?.hasAttribute('role')).toBe(false);
  fireEvent.click(preview.getByRole('button', { name: 'Reject Second child' }));

  fireEvent.click(preview.getByRole('button', { name: 'Apply selected' }));
  expect(applyMock).toHaveBeenCalledTimes(1);
  expect(applyMock).toHaveBeenLastCalledWith([items[0]]);
  const message = await preview.findByText('Applied 1 sub-story - COM-2.');
  expect(message).toBe(announcement);
  expect(message.closest('[aria-live="polite"]')).toBe(announcement);

  fireEvent.click(preview.getByRole('button', { name: 'Apply all' }));
  expect(applyMock).toHaveBeenCalledTimes(2);
  expect(applyMock).toHaveBeenLastCalledWith(items);
  expect(await preview.findByText('Applied 1 sub-story - COM-2.')).toBe(announcement);
});

it.each<[SplitApplyResponse, string]>([
  [{ created: [], existing: ['COM-9'] }, 'Applied 0 sub-stories - already existed: COM-9.'],
  [{ identifiers: ['COM-3'] }, 'Applied 1 sub-story - COM-3.'],
])('announces apply response %j', async (response, message) => {
  applyMock.mockResolvedValue(response);
  const preview = within(await renderPreview());
  fireEvent.click(preview.getByRole('button', { name: 'Apply selected' }));
  expect(await preview.findByText(message, { selector: liveRegion })).toBeTruthy();
});

it('disables apply buttons and shows loading labels/busy state while applying', async () => {
  let resolveApply!: (result: SplitApplyResponse) => void;
  applyMock.mockReturnValue(
    new Promise((resolve) => {
      resolveApply = resolve;
    })
  );
  const preview = within(await renderPreview());
  const applyAll = preview.getByRole<HTMLButtonElement>('button', { name: 'Apply all' });
  const controls = preview.getAllByRole<HTMLButtonElement>('button');

  fireEvent.click(applyAll);
  expect(applyAll.textContent).toBe('Applying all...');
  expect(applyAll.getAttribute('aria-busy')).toBe('true');
  for (const control of controls) expect(control.disabled).toBe(true);

  resolveApply({ created: ['COM-2'], existing: [] });
  await preview.findByText('Applied 1 sub-story - COM-2.', { selector: liveRegion });
  expect(applyAll.textContent).toBe('Apply all');
  expect(applyAll.getAttribute('aria-busy')).toBe('false');
  for (const control of controls) expect(control.disabled).toBe(false);
});

it('disables Apply selected when every item is rejected and re-enables when one is accepted', async () => {
  const preview = within(await renderPreview());
  fireEvent.click(preview.getByRole('button', { name: 'Reject First child' }));
  fireEvent.click(preview.getByRole('button', { name: 'Reject Second child' }));

  const applySelected = preview.getByRole<HTMLButtonElement>('button', { name: 'Apply selected' });
  const applyAll = preview.getByRole<HTMLButtonElement>('button', { name: 'Apply all' });
  expect(applySelected.disabled).toBe(true);
  expect(applyAll.disabled).toBe(false);

  fireEvent.click(preview.getByRole('button', { name: 'Accept First child' }));
  expect(applySelected.disabled).toBe(false);
});

it('announces apply failure via ErrorNote and aria-live without throwing', async () => {
  applyMock.mockRejectedValue(new Error('upstream down'));
  const preview = within(await renderPreview());
  fireEvent.click(preview.getByRole('button', { name: 'Apply selected' }));

  expect((await screen.findByRole('alert')).textContent).toBe(
    'Could not apply split items: upstream down'
  );
  expect(preview.getByText('Apply failed: upstream down', { selector: liveRegion })).toBeTruthy();
  for (const control of preview.getAllByRole<HTMLButtonElement>('button')) {
    expect(control.disabled).toBe(false);
  }
});

it('has the required tab order: item toggles in order, then Apply all, then Apply selected', async () => {
  const preview = await renderPreview();
  const controls = Array.from(
    preview.querySelectorAll('button, a[href], input, select, textarea, [tabindex]')
  );
  expect(
    controls.map((control) => control.getAttribute('aria-label') ?? control.textContent)
  ).toEqual([
    'Accept First child',
    'Reject First child',
    'Accept Second child',
    'Reject Second child',
    'Apply all',
    'Apply selected',
  ]);
  for (const toggle of controls.slice(0, -2)) {
    expect([...toggle.classList]).toEqual(expect.arrayContaining(['min-h-11', 'min-w-11']));
  }
  for (const button of controls.slice(-2)) {
    expect([...button.classList]).toEqual(
      expect.arrayContaining([
        'w-full',
        'sm:w-auto',
        'focus-visible:outline-2',
        'focus-visible:outline-offset-2',
        'focus-visible:outline-primary',
      ])
    );
  }
});
