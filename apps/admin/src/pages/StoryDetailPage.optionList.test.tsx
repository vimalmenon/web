import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { getStorySpecs, setStorySpecs, submitBlockedAnswer } from '../lib/helios';
import type { BacklogItem, StorySpecs } from '../lib/helios';
import StoryDetailPage from './StoryDetailPage';

const story: BacklogItem = {
  identifier: 'COM-12',
  title: 'Blocked story',
  state: 'Blocked',
  priority: 2,
  assignee: 'Maya',
  parent: 'COM-1',
  url: null,
  description: 'Needs an owner decision.',
  created_by: 'Elara',
  labels: ['UI'],
};

const blockedQuestion = {
  id: 'q1',
  text: 'Which lane should take this?',
  allow_other: true,
  options: [
    { id: 'opt1', label: 'Frontend', recommended: true },
    { id: 'opt2', label: 'Backend', recommended: false },
  ],
};

const specs: StorySpecs = {
  identifier: story.identifier,
  acceptance_criteria: 'Initial criteria',
  test_notes: '',
  copilot_prompt: '',
  blocked_by: [],
  test_evidence: [],
  started_at: null,
  completed_at: null,
  blocked_questions: [blockedQuestion],
};

const state = {
  backlog: [story],
  loadingBacklog: false,
  backlogLoadError: false,
  refreshBacklog: vi.fn().mockResolvedValue(undefined),
  loadDependencies: vi.fn().mockResolvedValue(undefined),
};

vi.mock('../context/ProductOwnerDataContext', () => ({ useProductOwnerData: () => state }));
vi.mock('../lib/helios', () => ({
  getStorySpecs: vi.fn(),
  setStorySpecs: vi.fn(),
  submitBlockedAnswer: vi.fn(),
}));

afterEach(cleanup);
beforeEach(() => {
  state.refreshBacklog.mockReset().mockResolvedValue(undefined);
  state.loadDependencies.mockReset().mockResolvedValue(undefined);
  vi.mocked(getStorySpecs).mockReset().mockResolvedValue(specs);
  vi.mocked(setStorySpecs).mockReset();
  vi.mocked(submitBlockedAnswer).mockReset().mockResolvedValue(undefined);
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

it('renders one <li> per option with a native button inside a numbered <ol>', async () => {
  renderPage();

  const frontend = await screen.findByRole('button', { name: /Frontend/ });
  const backend = screen.getByRole('button', { name: /Backend/ });
  const list = frontend.closest('ol');

  expect(list).not.toBeNull();
  expect(list?.tagName).toBe('OL');
  expect(list?.className).toContain('list-decimal');
  const items = Array.from(list?.children ?? []);
  expect(items).toHaveLength(2);
  expect(items.every((item) => item.tagName === 'LI')).toBe(true);
  expect(items[0].contains(frontend)).toBe(true);
  expect(items[1].contains(backend)).toBe(true);

  for (const button of [frontend, backend]) {
    expect(button.tagName).toBe('BUTTON');
    expect(button).toBeInstanceOf(HTMLButtonElement);
    expect(button.getAttribute('type')).toBe('button');
    expect((button as HTMLButtonElement).disabled).toBe(false);
    expect(button.tabIndex).toBe(0);
  }
  expect(list?.querySelectorAll('button')).toHaveLength(2);
  expect(list?.querySelectorAll('[role="button"]')).toHaveLength(0);
});

it('selects an option with the keyboard using Enter', async () => {
  const user = userEvent.setup();
  renderPage();

  const frontend = await screen.findByRole('button', { name: /Frontend/ });
  const submit = screen.getByRole('button', { name: 'Submit' });
  expect((submit as HTMLButtonElement).disabled).toBe(true);

  frontend.focus();
  expect(document.activeElement).toBe(frontend);
  await user.keyboard('{Enter}');

  expect(frontend.getAttribute('aria-pressed')).toBe('true');
  expect((submit as HTMLButtonElement).disabled).toBe(false);
});

it('selects an option with the keyboard using Space', async () => {
  const user = userEvent.setup();
  renderPage();

  const backend = await screen.findByRole('button', { name: /Backend/ });
  backend.focus();
  expect(document.activeElement).toBe(backend);
  await user.keyboard(' ');

  expect(backend.getAttribute('aria-pressed')).toBe('true');
  expect(screen.getByRole('button', { name: /Frontend/ }).getAttribute('aria-pressed')).toBe(
    'false'
  );
  expect((screen.getByRole('button', { name: 'Submit' }) as HTMLButtonElement).disabled).toBe(
    false
  );
});
