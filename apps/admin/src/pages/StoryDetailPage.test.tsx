import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { Link, MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { submitAnswer } from '../lib/api';
import { getStorySpecs, setStorySpecs } from '../lib/helios';
import type { BacklogItem, BlockedQuestion, StorySpecs } from '../lib/helios';
import { listFocusAreas } from '../lib/oracle';
import StoryDetailPage from './StoryDetailPage';
import { BreadcrumbProvider } from '../context/BreadcrumbContext';
import { Breadcrumbs } from '../components/Breadcrumbs';

const story: BacklogItem = {
  identifier: 'COM-12',
  title: 'Standalone story',
  state: 'In Review',
  priority: 2,
  assignee: 'Maya',
  parent: 'COM-1',
  url: null,
  description: 'First paragraph.\nSecond paragraph.',
  created_by: 'Elara',
  labels: ['UI', 'Features'],
};

const emptyDraft = {
  acceptance_criteria: '',
  test_notes: '',
  copilot_prompt: '',
  blocked_by: [],
  test_evidence: [],
};
const specs: StorySpecs = {
  ...emptyDraft,
  identifier: story.identifier,
  acceptance_criteria: 'Initial criteria',
  started_at: null,
  completed_at: null,
};

const blockedQuestion: BlockedQuestion = {
  id: 'q1',
  text: 'Which lane should take this?',
  options: [
    { id: 'opt-mac2', label: 'Use mac2 lane', recommended: true },
    { id: 'opt-mac3', label: 'Use mac3 lane' },
  ],
  allow_other: true,
  asked_at: '2026-12-18T00:00:00+00:00',
  asked_by: 'Elara',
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
vi.mock('../lib/oracle', () => ({ listFocusAreas: vi.fn() }));
vi.mock('../lib/helios', () => ({
  getStorySpecs: vi.fn(),
  setStorySpecs: vi.fn(),
}));

afterEach(cleanup);
beforeEach(() => {
  state.backlog = [story];
  state.loadingBacklog = false;
  state.backlogLoadError = false;
  vi.clearAllMocks();
  state.refreshBacklog.mockReset().mockResolvedValue(undefined);
  state.loadDependencies.mockReset().mockResolvedValue(undefined);
  vi.mocked(getStorySpecs).mockReset().mockResolvedValue(specs);
  vi.mocked(setStorySpecs).mockReset();
  vi.mocked(listFocusAreas)
    .mockReset()
    .mockResolvedValue({
      focuses: ['Platform'],
      active: 'Platform',
      features: { Platform: null },
      inherited: false,
    });
  vi.mocked(submitAnswer)
    .mockReset()
    .mockResolvedValue({ identifier: 'COM-12', state: 'Todo', blocked_questions: [] });
});

function renderPage(path = '/stories/COM-12') {
  const page = () => (
    <MemoryRouter initialEntries={[path]}>
      <BreadcrumbProvider>
        <Breadcrumbs />
        <Link to="/stories/COM-13">Next story</Link>
        <Routes>
          <Route path="/stories/backlog" element={<h2>Story backlog</h2>} />
          <Route path="/stories/:identifier" element={<StoryDetailPage />} />
        </Routes>
      </BreadcrumbProvider>
    </MemoryRouter>
  );
  const { rerender } = render(page());
  return () => rerender(page());
}

function setupBlocked() {
  state.backlog = [{ ...story, state: 'Blocked' }];
  vi.mocked(getStorySpecs).mockResolvedValue({ ...specs, blocked_questions: [blockedQuestion] });
  const rerender = renderPage();
  state.loadDependencies.mockImplementation(async () => {
    state.backlog = [{ ...story, state: 'Todo' }];
    rerender();
  });
}

it.each([
  ['admin', 'Admin'],
  ['completeautomate', 'Complete Automate'],
  ['vimalmenon', 'Vimal Menon'],
  ['custom-scope', 'custom-scope'],
])('shows the %s profile and its owned focus', async (profile, label) => {
  state.backlog = [{ ...story, labels: [`profile:${profile}`] }];
  renderPage();

  expect(screen.getByText('Product profile')).toBeTruthy();
  expect(screen.getByText(label)).toBeTruthy();
  expect(screen.queryByText(`profile:${profile}`)).toBeNull();
  expect(screen.getByText('Inherited focus')).toBeTruthy();
  expect(await screen.findByText('Platform')).toBeTruthy();
  expect(listFocusAreas).toHaveBeenCalledExactlyOnceWith(profile);
  expect(screen.queryByText('global fallback')).toBeNull();
});

it('shows an unassigned story without fetching or guessing a focus', async () => {
  state.backlog = [{ ...story, labels: ['UI'] }];
  renderPage();

  expect(screen.getByText('Unassigned')).toBeTruthy();
  expect(screen.getByText('Unassigned profile — no focus is inherited.')).toBeTruthy();
  expect(screen.queryByText('Admin')).toBeNull();
  expect(screen.queryByText('Platform')).toBeNull();
  expect(listFocusAreas).not.toHaveBeenCalled();
  await screen.findByText(specs.acceptance_criteria);
});

it.each([
  ['Marketing', 'Marketing'],
  [null, 'No active focus in global fallback'],
])('identifies inherited focus when the fallback active value is %s', async (active, text) => {
  state.backlog = [{ ...story, labels: ['profile:completeautomate'] }];
  vi.mocked(listFocusAreas).mockResolvedValue({
    focuses: [],
    active: null,
    features: {},
    inherited: true,
    fallback: { focuses: ['Marketing', 'SEO'], active, features: {} },
  });
  renderPage();

  expect(await screen.findByText(text)).toBeTruthy();
  expect(screen.getByText('global fallback')).toBeTruthy();
});

it('shows loading and then an error when the profile focus request fails', async () => {
  state.backlog = [{ ...story, labels: ['profile:admin'] }];
  vi.mocked(listFocusAreas).mockRejectedValue(new Error('Focus unavailable'));
  renderPage();

  expect(screen.getByText('Loading focus…')).toBeTruthy();
  expect(await screen.findByText('Could not load focus.')).toBeTruthy();
  expect(screen.queryByText('global fallback')).toBeNull();
});

it('waits for the entry refresh before showing a missing story with a working back link', async () => {
  state.backlog = [];
  let finish = () => {};
  state.refreshBacklog.mockReturnValueOnce(
    new Promise<void>((resolve) => {
      finish = resolve;
    })
  );
  renderPage();
  expect(screen.getByText('Loading')).toBeTruthy();
  expect(screen.queryByText(/was not found/)).toBeNull();
  await act(async () => finish());
  expect(screen.getByText('Story COM-12 was not found in the backlog.')).toBeTruthy();
  expect(getStorySpecs).not.toHaveBeenCalled();
  expect(screen.getByRole('navigation', { name: 'Story pages' })).toBeTruthy();
  fireEvent.click(screen.getByRole('link', { name: 'Back to backlog' }));
  expect(screen.getByRole('heading', { name: 'Story backlog' })).toBeTruthy();
});

it('finds a newly added story after the entry refresh', async () => {
  state.backlog = [];
  let finish = () => {};
  state.refreshBacklog.mockReturnValueOnce(
    new Promise<void>((resolve) => {
      finish = resolve;
    })
  );
  renderPage();
  expect(screen.queryByText(/was not found/)).toBeNull();
  state.backlog = [story];
  await act(async () => finish());
  expect(await screen.findByText(specs.acceptance_criteria)).toBeTruthy();
});

it('retries a backlog error without showing a misleading missing message', async () => {
  state.backlog = [];
  state.backlogLoadError = true;
  renderPage();
  const alert = within(await screen.findByRole('alert'));
  expect(alert.getByText('Could not load the backlog.')).toBeTruthy();
  expect(screen.queryByText(/was not found/)).toBeNull();
  fireEvent.click(alert.getByRole('button', { name: 'Retry' }));
  expect(state.refreshBacklog).toHaveBeenCalledTimes(2);
});

it('shows metadata while specs load, then retries a spec error and opens stored blockers', async () => {
  vi.mocked(getStorySpecs)
    .mockRejectedValueOnce(new Error('Unavailable'))
    .mockResolvedValueOnce({
      ...specs,
      blocked_by: ['COM-45'],
    });
  renderPage();
  expect(screen.getByRole('heading', { name: 'COM-12 — Standalone story' })).toBeTruthy();
  for (const value of [
    'In Review',
    'High',
    'COM-1',
    'Maya',
    'Elara',
    'First paragraph. Second paragraph.',
  ]) {
    expect(screen.getByText(value)).toBeTruthy();
  }
  expect(
    within(screen.getByRole('list', { name: 'Story labels' })).getAllByRole('listitem')
  ).toHaveLength(2);
  expect(screen.getByText('Loading')).toBeTruthy();
  const alert = within(await screen.findByRole('alert'));
  expect(alert.getByText('Could not load story specs.')).toBeTruthy();
  fireEvent.click(alert.getByRole('button', { name: 'Retry' }));
  expect(await screen.findByText('COM-45')).toBeTruthy();
  expect(getStorySpecs).toHaveBeenNthCalledWith(2, 'COM-12');
});

it.each(['In Review', 'Done', 'Canceled', 'Archived', 'Duplicate'])(
  'shows read-only specs for a %s story',
  async (stateName) => {
    state.backlog = [{ ...story, state: stateName }];
    renderPage();
    expect(await screen.findByText(specs.acceptance_criteria)).toBeTruthy();
    expect(screen.queryByRole('textbox', { name: 'Acceptance criteria' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Save specs' })).toBeNull();
    expect(setStorySpecs).not.toHaveBeenCalled();
  }
);

it('edits acceptance criteria and blockers, then uses the saved response and reloads dependencies', async () => {
  state.backlog = [{ ...story, state: 'In Progress' }];
  const expected = {
    ...emptyDraft,
    acceptance_criteria: 'Given new criteria',
    blocked_by: ['COM-8', 'COM-9'],
  };
  const saved = { ...specs, ...expected, acceptance_criteria: 'Normalized criteria' };
  let resolveSave: (value: StorySpecs) => void = () => {
    throw new Error('Save not called');
  };
  vi.mocked(setStorySpecs).mockReturnValue(
    new Promise((resolve) => {
      resolveSave = resolve;
    })
  );
  renderPage();
  const criteria = await screen.findByLabelText<HTMLTextAreaElement>('Acceptance criteria');
  expect(criteria.id).toBe('acceptance-criteria-COM-12');
  fireEvent.change(criteria, { target: { value: expected.acceptance_criteria } });
  fireEvent.click(screen.getByRole('button', { name: 'Add optional details' }));
  const blockers = screen.getByLabelText<HTMLInputElement>('Blocked by');
  expect(blockers.id).toBe('blocked-by-COM-12');
  fireEvent.focus(blockers);
  fireEvent.change(blockers, { target: { value: 'COM-8,' } });
  expect(blockers.value).toBe('COM-8,');
  fireEvent.change(blockers, { target: { value: 'COM-8, COM-9' } });
  fireEvent.blur(blockers);
  fireEvent.click(screen.getByRole('button', { name: 'Save specs' }));
  expect(setStorySpecs).toHaveBeenCalledExactlyOnceWith('COM-12', expected);
  expect(screen.getByRole('button', { name: 'Saving…' }).hasAttribute('disabled')).toBe(true);
  expect(state.loadDependencies).not.toHaveBeenCalled();
  await act(async () => resolveSave(saved));
  expect(criteria.value).toBe('Normalized criteria');
  expect(state.loadDependencies).toHaveBeenCalledOnce();
});

it('preserves the draft on save failure and clears the error after a successful retry', async () => {
  state.backlog = [{ ...story, state: 'In Progress' }];
  vi.mocked(setStorySpecs)
    .mockRejectedValueOnce(new Error('Save failed'))
    .mockResolvedValueOnce(specs);
  renderPage();
  const criteria = await screen.findByLabelText<HTMLTextAreaElement>('Acceptance criteria');
  fireEvent.change(criteria, { target: { value: 'Unsaved change' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save specs' }));
  expect((await screen.findByRole('alert')).textContent).toBe('Could not save story specs.');
  expect(criteria.value).toBe('Unsaved change');
  expect(state.loadDependencies).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Save specs' }));
  await waitFor(() => expect(criteria.value).toBe(specs.acceptance_criteria));
  expect(screen.queryByRole('alert')).toBeNull();
});

it('replaces the draft and defaults on identifier changes, without applying a stale request', async () => {
  state.backlog = [
    story,
    {
      ...story,
      identifier: 'COM-13',
      state: null,
      priority: null,
      parent: null,
      assignee: null,
      created_by: null,
      labels: [],
      description: null,
    },
  ];
  let resolveOld: (value: StorySpecs) => void = () => {
    throw new Error('Load not called');
  };
  vi.mocked(getStorySpecs)
    .mockReturnValueOnce(
      new Promise((resolve) => {
        resolveOld = resolve;
      })
    )
    .mockResolvedValueOnce({ ...specs, ...emptyDraft, identifier: 'COM-13' });
  renderPage();
  fireEvent.click(screen.getByRole('link', { name: 'Next story' }));
  expect(getStorySpecs).toHaveBeenNthCalledWith(2, 'COM-13');
  const criteria = await screen.findByLabelText<HTMLTextAreaElement>('Acceptance criteria');
  await act(async () => resolveOld(specs));
  expect(criteria.id).toBe('acceptance-criteria-COM-13');
  expect(criteria.value).toBe('');
  expect(screen.getByText('No state')).toBeTruthy();
});

it('disables Submit until an option is selected or non-empty Other text is entered', async () => {
  setupBlocked();
  const submit = await screen.findByRole<HTMLButtonElement>('button', { name: 'Submit' });
  expect(submit.disabled).toBe(true);

  fireEvent.click(screen.getByRole('button', { name: /Use mac2 lane/ }));
  expect(submit.disabled).toBe(false);

  fireEvent.click(screen.getByRole('button', { name: 'Other' }));
  expect(submit.disabled).toBe(true);
  const textarea = screen.getByRole('textbox', {
    name: `Other answer for ${blockedQuestion.text}`,
  });
  fireEvent.change(textarea, { target: { value: '   ' } });
  expect(submit.disabled).toBe(true);
  fireEvent.change(textarea, { target: { value: 'Use another lane' } });
  expect(submit.disabled).toBe(false);
});

it('submits the selected option_id payload and refreshes story state to Todo after the final answer', async () => {
  setupBlocked();
  fireEvent.click(await screen.findByRole('button', { name: /Use mac2 lane/ }));
  expect(screen.getByText('Blocked')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
  expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Submitting…' }).disabled).toBe(
    true
  );
  expect(state.loadDependencies).not.toHaveBeenCalled();

  expect(await screen.findByText('Todo')).toBeTruthy();
  expect(submitAnswer).toHaveBeenCalledExactlyOnceWith('COM-12', 'q1', {
    option_id: 'opt-mac2',
  });
  expect(state.loadDependencies).toHaveBeenCalledOnce();
});

it('submits the trimmed Other free-text payload and refreshes to Todo', async () => {
  setupBlocked();
  fireEvent.click(await screen.findByRole('button', { name: 'Other' }));
  fireEvent.change(
    screen.getByRole('textbox', { name: `Other answer for ${blockedQuestion.text}` }),
    { target: { value: '  Use mac3 for this  ' } }
  );
  fireEvent.click(screen.getByRole('button', { name: 'Submit' }));

  expect(await screen.findByText('Todo')).toBeTruthy();
  expect(submitAnswer).toHaveBeenCalledExactlyOnceWith('COM-12', 'q1', {
    free_text: 'Use mac3 for this',
  });
  expect(state.loadDependencies).toHaveBeenCalledOnce();
});

it('shows an error and keeps the form enabled for retry when answer submission fails', async () => {
  vi.mocked(submitAnswer).mockRejectedValueOnce(new Error('boom'));
  setupBlocked();
  const option = await screen.findByRole('button', { name: /Use mac2 lane/ });
  fireEvent.click(option);
  fireEvent.click(screen.getByRole('button', { name: 'Submit' }));

  expect(await screen.findByText('Could not submit answer.')).toBeTruthy();
  expect(state.loadDependencies).not.toHaveBeenCalled();
  expect(option.getAttribute('aria-pressed')).toBe('true');
  expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Submit' }).disabled).toBe(false);
});

it('renders breadcrumb navigation', async () => {
  renderPage();

  const breadcrumb = await screen.findByRole('navigation', { name: 'Breadcrumb' });
  expect(breadcrumb).toBeTruthy();
  expect(screen.getAllByRole('link', { name: 'Epics' }).length).toBeGreaterThan(0);
  expect(screen.getAllByRole('link', { name: 'Stories' }).length).toBeGreaterThan(0);
});
