import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { getStorySpecs, setStorySpecs, submitBlockedAnswer } from '../lib/helios';
import type { BacklogItem, BlockedQuestion, StorySpecs } from '../lib/helios';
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

it('renders the blocked-questions panel with numbered options and Recommended badge', async () => {
  renderPage();

  const heading = await screen.findByRole('heading', { name: 'Blocked questions' });
  expect(heading.closest('section.rounded-card')).toBeTruthy();
  const question = screen.getByText('Which lane should take this?');
  expect(question).toBeTruthy();
  const list = question.parentElement?.querySelector('ol');
  expect(list?.tagName).toBe('OL');
  expect(screen.getByRole('button', { name: /Frontend/ }).textContent).toContain('Recommended');
  expect(screen.getByRole('button', { name: /Backend/ })).toBeTruthy();
});

it('selects an option and submits it', async () => {
  renderPage();
  const option = await screen.findByRole('button', { name: /Frontend/ });
  fireEvent.click(option);
  expect(option.getAttribute('aria-pressed')).toBe('true');

  const submit = screen.getByRole('button', { name: 'Submit' });
  expect((submit as HTMLButtonElement).disabled).toBe(false);
  fireEvent.click(submit);

  await waitFor(() =>
    expect(submitBlockedAnswer).toHaveBeenCalledWith('COM-12', 'q1', { option_id: 'opt1' })
  );
  await waitFor(() => expect(state.loadDependencies).toHaveBeenCalledTimes(1));
});

it('labels the Other textarea and submits its free text', async () => {
  renderPage();
  fireEvent.click(await screen.findByRole('button', { name: 'Other' }));

  const label = 'Other answer for Which lane should take this?';
  const other = screen.getByLabelText(label);
  expect(other).toBeInstanceOf(HTMLTextAreaElement);
  expect(screen.getByRole('textbox', { name: label })).toBe(other);
  expect(other.id).toBe('other-answer-q1');
  expect(document.querySelector('label[for="other-answer-q1"]')?.textContent).toContain(label);

  const submit = screen.getByRole('button', { name: 'Submit' });
  expect((submit as HTMLButtonElement).disabled).toBe(true);

  fireEvent.change(other, { target: { value: '  Use the existing flow  ' } });
  expect((submit as HTMLButtonElement).disabled).toBe(false);
  fireEvent.click(submit);

  await waitFor(() =>
    expect(submitBlockedAnswer).toHaveBeenCalledWith('COM-12', 'q1', {
      text: 'Use the existing flow',
    })
  );
});

it.each([undefined, null, []])(
  'hides the panel when blocked_questions is %s',
  async (questions) => {
    vi.mocked(getStorySpecs).mockResolvedValue({
      ...specs,
      blocked_questions: questions as BlockedQuestion[] | null | undefined,
    } as StorySpecs);
    renderPage();

    expect(await screen.findByText('Initial criteria')).toBeTruthy();
    expect(screen.queryByRole('heading', { name: 'Blocked questions' })).toBeNull();
  }
);
