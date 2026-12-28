import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { getStorySpecs, type BacklogItem } from '../lib/helios';
import StoryDetailPage from './StoryDetailPage';

const story: BacklogItem = {
  identifier: 'COM-12',
  title: 'Lifecycle story',
  state: 'Done',
  priority: 2,
  assignee: 'Maya',
  parent: 'COM-1',
  url: null,
  description: 'Details',
  created_by: 'Elara',
  acceptance_criteria: 'All done',
  started_at: '2026-12-20T10:00:00Z',
  completed_at: '2026-12-21T10:00:00Z',
  labels: ['UI'],
};

const state = {
  backlog: [story],
  loadingBacklog: false,
  backlogLoadError: false,
  refreshBacklog: vi.fn().mockResolvedValue(undefined),
  loadDependencies: vi.fn().mockResolvedValue(undefined),
};

vi.mock('../context/ProductOwnerDataContext', () => ({ useProductOwnerData: () => state }));
vi.mock('../lib/api', () => ({ submitAnswer: vi.fn() }));
vi.mock('../lib/helios', () => ({
  getStorySpecs: vi.fn(),
  setStorySpecs: vi.fn(),
}));

afterEach(cleanup);
beforeEach(() => {
  state.backlog = [story];
  vi.clearAllMocks();
  vi.mocked(getStorySpecs).mockResolvedValue({
    identifier: story.identifier,
    acceptance_criteria: 'Initial criteria',
    test_notes: '',
    copilot_prompt: '',
    blocked_by: [],
    test_evidence: [],
    started_at: '2026-12-20T10:00:00Z',
    completed_at: '2026-12-21T10:00:00Z',
  });
});

function renderPage() {
  render(
    <MemoryRouter initialEntries={['/stories/COM-12']}>
      <Routes>
        <Route path="/stories/:identifier" element={<StoryDetailPage />} />
      </Routes>
    </MemoryRouter>
  );
}

const panelClasses = [
  'text-sm',
  'leading-relaxed',
  'text-badge-neutral',
  'min-w-0',
  'max-w-full',
  'w-full',
];

it('renders read-only LifecycleChecklist below the story detail header and specs', async () => {
  renderPage();

  await screen.findByRole('heading', { level: 2, name: 'Lifecycle v2' });
  const lifecycle = screen.getByRole('region', { name: 'Lifecycle v2' });
  const checklist = within(lifecycle);
  expect(checklist.getAllByRole('listitem')).toHaveLength(6);
  expect(checklist.getByText('6 of 6 gates passing')).toBeTruthy();
  expect(checklist.getByText('All gates passing')).toBeTruthy();
  expect(checklist.queryByRole('button')).toBeNull();

  const header = screen.getByRole('heading', { level: 1, name: 'COM-12 — Lifecycle story' });
  const criteria = await screen.findByText('Initial criteria');
  const wrapper = screen.getByTestId('lifecycle-checklist-panel');
  expect(wrapper.contains(lifecycle)).toBe(true);
  expect(wrapper.parentElement?.lastElementChild).toBe(wrapper);
  expect(wrapper.previousElementSibling?.contains(criteria)).toBe(true);
  expect(header.compareDocumentPosition(lifecycle) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  expect([...wrapper.classList]).toEqual(expect.arrayContaining(panelClasses));
});

it('keeps failing gates read-only and contained when story is incomplete', async () => {
  state.backlog = [{ ...story, state: 'In Review', started_at: null, acceptance_criteria: null }];
  renderPage();

  const lifecycle = await screen.findByRole('region', { name: 'Lifecycle v2' });
  const row = within(lifecycle).getByRole('listitem', {
    name: /Acceptance criteria present failing/,
  });
  const fix = within(row).getByRole('button', { name: 'Add acceptance criteria' });
  fireEvent.click(fix);
  expect(within(row).getByText('Fail')).toBeTruthy();
  expect(screen.queryByRole('textbox', { name: 'Acceptance criteria' })).toBeNull();
  expect([...screen.getByTestId('lifecycle-checklist-panel').classList]).toEqual(
    expect.arrayContaining(panelClasses)
  );
});
