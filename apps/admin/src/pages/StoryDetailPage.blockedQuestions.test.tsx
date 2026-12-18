import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { submitAnswer } from '../lib/api';
import { getStorySpecs, setStorySpecs } from '../lib/helios';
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
vi.mock('../lib/api', () => ({ submitAnswer: vi.fn() }));
vi.mock('../lib/helios', () => ({
  getStorySpecs: vi.fn(),
  setStorySpecs: vi.fn(),
}));

afterEach(cleanup);
beforeEach(() => {
  state.refreshBacklog.mockReset().mockResolvedValue(undefined);
  state.loadDependencies.mockReset().mockResolvedValue(undefined);
  vi.mocked(getStorySpecs).mockReset().mockResolvedValue(specs);
  vi.mocked(setStorySpecs).mockReset();
  vi.mocked(submitAnswer)
    .mockReset()
    .mockResolvedValue({ identifier: 'COM-12', state: 'Todo', blocked_questions: [] });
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
    expect(submitAnswer).toHaveBeenCalledWith('COM-12', 'q1', { option_id: 'opt1' })
  );
  await waitFor(() => expect(state.refreshBacklog).toHaveBeenCalledTimes(2));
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
    expect(submitAnswer).toHaveBeenCalledWith('COM-12', 'q1', {
      free_text: 'Use the existing flow',
    })
  );
  await waitFor(() => expect(state.refreshBacklog).toHaveBeenCalledTimes(2));
  await waitFor(() => expect(state.loadDependencies).toHaveBeenCalledTimes(1));
});

it('disables Submit until an option is selected or Other text is non-empty', async () => {
  renderPage();
  const submit = await screen.findByRole<HTMLButtonElement>('button', { name: 'Submit' });
  expect(submit.disabled).toBe(true);

  fireEvent.click(screen.getByRole('button', { name: /Frontend/ }));
  expect(submit.disabled).toBe(false);

  fireEvent.click(screen.getByRole('button', { name: 'Other' }));
  expect(submit.disabled).toBe(true);

  const other = screen.getByLabelText('Other answer for Which lane should take this?');
  fireEvent.change(other, { target: { value: '   ' } });
  expect(submit.disabled).toBe(true);
  fireEvent.change(other, { target: { value: 'Use the existing flow' } });
  expect(submit.disabled).toBe(false);
});

it('refetches story state and renders Todo after the final answer', async () => {
  renderPage();
  expect(screen.getByText('Blocked')).toBeTruthy();
  const option = await screen.findByRole('button', { name: /Frontend/ });
  state.refreshBacklog.mockClear();

  fireEvent.click(option);
  fireEvent.click(screen.getByRole('button', { name: 'Submit' }));

  await waitFor(() =>
    expect(submitAnswer).toHaveBeenCalledWith('COM-12', 'q1', { option_id: 'opt1' })
  );
  await waitFor(() => expect(state.refreshBacklog).toHaveBeenCalledTimes(1));
  await waitFor(() => expect(state.loadDependencies).toHaveBeenCalledTimes(1));
  expect(await screen.findByText('Todo')).toBeTruthy();
  expect(screen.queryByText('Blocked')).toBeNull();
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
