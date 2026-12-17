import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useParams } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import {
  getAllStorySpecs,
  getStorySpecs,
  qaReview,
  type BacklogItem,
  type StorySpecs,
} from '../lib/helios';
import StoryQaReviewQueuePage from './StoryQaReviewQueuePage';

const state = {
  backlog: [] as BacklogItem[],
  loadingBacklog: false,
  backlogLoadError: false,
  error: false,
  refreshBacklog: vi.fn(),
};

vi.mock('../context/ProductOwnerDataContext', () => ({ useProductOwnerData: () => state }));
vi.mock('../lib/helios', () => ({
  getAllStorySpecs: vi.fn(),
  getStorySpecs: vi.fn(),
  qaReview: vi.fn(),
}));

afterEach(cleanup);
beforeEach(() => {
  state.backlog = [];
  state.loadingBacklog = false;
  state.backlogLoadError = false;
  state.error = false;
  state.refreshBacklog.mockReset();
  vi.mocked(getAllStorySpecs).mockReset().mockResolvedValue([]);
  vi.mocked(getStorySpecs)
    .mockReset()
    .mockImplementation(async (id) => spec(id));
  vi.mocked(qaReview).mockReset();
});

function DetailProbe() {
  return <h2>Specs for {useParams().identifier}</h2>;
}

async function renderPage() {
  await act(async () => {
    render(
      <MemoryRouter initialEntries={['/stories/qa-review']}>
        <Routes>
          <Route path="/stories/qa-review" element={<StoryQaReviewQueuePage />} />
          <Route path="/stories/:identifier" element={<DetailProbe />} />
        </Routes>
      </MemoryRouter>
    );
  });
}

function item(identifier: string, overrides: Partial<BacklogItem> = {}): BacklogItem {
  return {
    identifier,
    title: `Story ${identifier}`,
    state: 'In Review',
    priority: 1,
    assignee: null,
    parent: null,
    url: null,
    description: null,
    labels: [],
    ...overrides,
  };
}

function spec(identifier: string, overrides: Partial<StorySpecs> = {}): StorySpecs {
  return {
    identifier,
    acceptance_criteria: '',
    test_notes: '',
    copilot_prompt: '',
    blocked_by: [],
    test_evidence: [],
    started_at: null,
    completed_at: null,
    ...overrides,
  };
}

it('shows a skeleton and disables refresh during the initial load', async () => {
  state.loadingBacklog = true;
  await renderPage();
  expect(screen.getByText('Loading')).toBeTruthy();
  const refresh = screen.getByRole('button', { name: 'Refresh' });
  expect(refresh.getAttribute('aria-busy')).toBe('true');
  expect(refresh.hasAttribute('disabled')).toBe(true);
});

it('exposes the backlog error and retries from the notice', async () => {
  state.backlogLoadError = true;
  await renderPage();
  const alert = within(screen.getByRole('alert'));
  expect(alert.getByText('Could not load the backlog.')).toBeTruthy();
  expect(screen.queryByText('No stories are awaiting QA review.')).toBeNull();
  fireEvent.click(alert.getByRole('button', { name: 'Retry' }));
  expect(state.refreshBacklog).toHaveBeenCalledTimes(2);
});

it('surfaces a failed Backlog action distinctly from a load failure', async () => {
  state.error = true;
  state.backlog = [item('COM-1')];
  await renderPage();
  expect(screen.getByRole('alert').textContent).toContain('A Backlog action failed.');
});

it('shows a retryable error and refetches when specs fail to load', async () => {
  vi.mocked(getAllStorySpecs).mockRejectedValueOnce(new Error('boom'));
  state.backlog = [item('COM-1')];
  await renderPage();

  const alert = within(screen.getByRole('alert'));
  expect(
    alert.getByText('Could not load story specs. Metrics and the ledger may be incomplete.')
  ).toBeTruthy();

  await act(async () => {
    fireEvent.click(alert.getByRole('button', { name: 'Retry' }));
  });

  expect(vi.mocked(getAllStorySpecs).mock.calls.length).toBe(2);
});

it('shows an empty state when no stories are awaiting review and offers refresh', async () => {
  state.backlog = [item('COM-8', { state: 'Done' })];
  await renderPage();
  expect(screen.getByText('No stories are awaiting QA review.')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Refresh' }));
  expect(state.refreshBacklog).toHaveBeenCalledTimes(2);
});

it('Refresh refetches specs alongside the backlog', async () => {
  state.backlog = [item('COM-1')];
  await renderPage();

  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Refresh' }));
  });

  expect(state.refreshBacklog).toHaveBeenCalledTimes(2);
  expect(vi.mocked(getAllStorySpecs).mock.calls.length).toBe(2);
});

it('ranks only In Review stories by priority then identifier and links to their specs', async () => {
  state.backlog = [
    item('COM-1', { priority: null }),
    item('COM-4'),
    item('COM-2', { parent: 'COM-10', created_by: 'Elara', assignee: 'Maya' }),
    item('COM-3', { priority: 2 }),
    item('COM-5', { state: 'In Progress' }),
  ];
  await renderPage();
  const nav = within(screen.getByRole('navigation', { name: 'Story pages' }));
  expect(nav.getByRole('link', { name: 'QA Review', current: 'page' })).toBeTruthy();
  expect(
    screen
      .getAllByRole('heading', { level: 3 })
      .filter((node) => node.textContent !== 'QA ledger')
      .map((node) => node.textContent)
  ).toEqual([
    'COM-2: Story COM-2',
    'COM-4: Story COM-4',
    'COM-3: Story COM-3',
    'COM-1: Story COM-1',
  ]);
  const first = within(screen.getAllByRole('listitem')[0]);
  for (const text of [
    'In Review',
    'Urgent',
    'Main story: COM-10',
    'Created by: Elara',
    'Assignee: Maya',
  ]) {
    expect(first.getByText(text)).toBeTruthy();
  }
  expect(first.getByRole('link', { name: 'Review in Backlog' }).getAttribute('href')).toBe(
    '/stories/backlog?story=COM-2'
  );
  const specs = first.getByRole('link', { name: 'View specs' });
  expect(specs.getAttribute('href')).toBe('/stories/COM-2');
  fireEvent.click(specs);
  expect(screen.getByRole('heading', { name: 'Specs for COM-2' })).toBeTruthy();
});

it('shows QA metrics from the backlog and recorded verdicts', async () => {
  state.backlog = [item('COM-1'), item('COM-2'), item('COM-3', { state: 'Done' })];
  vi.mocked(getAllStorySpecs).mockResolvedValue([
    spec('COM-3', {
      qa_verdict: 'pass',
      submitted_for_review_at: '2026-12-17T09:00:00Z',
      qa_reviewed_at: '2026-12-17T10:30:00Z',
    }),
  ]);

  await renderPage();

  expect(screen.getByText('Awaiting review').nextElementSibling?.textContent).toBe('2');
  expect(screen.getByText('Passed').nextElementSibling?.textContent).toBe('1');
  expect(screen.getByText('Failed').nextElementSibling?.textContent).toBe('0');
  expect(screen.getByText('Avg time in review').nextElementSibling?.textContent).toBe('2h');
});

it('shows acceptance criteria and evidence counts on review rows', async () => {
  state.backlog = [item('COM-1'), item('COM-2')];
  vi.mocked(getAllStorySpecs).mockResolvedValue([
    spec('COM-1', {
      acceptance_criteria: 'The result is visible.',
      test_evidence: ['https://example.com/test'],
      qa_evidence: ['https://example.com/qa/1', 'https://example.com/qa/2'],
    }),
  ]);

  await renderPage();

  const [withSpecs, withoutSpecs] = screen.getAllByRole('listitem');
  expect(within(withSpecs).getByText('AC')).toBeTruthy();
  expect(within(withSpecs).getByText('2 evidence')).toBeTruthy();
  expect(within(withoutSpecs).getByText('AC missing')).toBeTruthy();
  expect(within(withoutSpecs).getByText('0 evidence')).toBeTruthy();
});

it('hides the verdict editor when the selected story leaves In Review', async () => {
  state.backlog = [item('COM-1')];
  await renderPage();
  await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Review' })));
  expect(screen.getByRole('button', { name: 'Submit verdict' })).toBeTruthy();

  state.backlog = [item('COM-1', { state: 'Done' })];
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Refresh' }));
  });

  expect(screen.queryByRole('button', { name: 'Submit verdict' })).toBeNull();
});

it('requires QA evidence before submitting a pass', async () => {
  state.backlog = [item('COM-1')];
  vi.mocked(getStorySpecs).mockResolvedValue(
    spec('COM-1', { acceptance_criteria: 'The result is visible.' })
  );
  await renderPage();
  await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Review' })));
  expect(screen.queryByRole('alert')).toBe(null);

  fireEvent.click(screen.getByRole('button', { name: 'Submit verdict' }));

  expect(screen.getByRole('alert').textContent).toBe('Add a QA evidence link before signing off.');
  expect(vi.mocked(qaReview).mock.calls.length).toBe(0);
});

it('blocks a pass when the story has no resolved acceptance criteria', async () => {
  state.backlog = [item('COM-1')];
  await renderPage();
  await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Review' })));
  fireEvent.change(screen.getByLabelText('QA evidence links (required to sign off)'), {
    target: { value: 'https://example.com/qa' },
  });

  fireEvent.click(screen.getByRole('button', { name: 'Submit verdict' }));

  expect(screen.getByRole('alert').textContent).toBe(
    'Acceptance criteria are required before QA sign-off.'
  );
  expect(vi.mocked(qaReview).mock.calls.length).toBe(0);
});

it('submits a pass with the reviewed specs token and refreshes the backlog and specs', async () => {
  state.backlog = [item('COM-1', { description: '## Acceptance criteria\nStale criteria.' })];
  vi.mocked(getStorySpecs).mockResolvedValue(
    spec('COM-1', {
      qa_story_description: '## Acceptance criteria\nThe result is visible.',
      qa_submission_token: 'submitted:criteria-revision',
    })
  );
  vi.mocked(qaReview).mockResolvedValue({
    identifier: 'COM-1',
    state: 'Done',
    verdict: 'pass',
    findings: '',
    evidence: ['https://example.com/qa'],
    reviewer: 'Maya',
    reviewed_at: '2026-12-17T10:30:00Z',
  });
  await renderPage();
  await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Review' })));
  expect(screen.getByText('The result is visible.')).toBeTruthy();
  fireEvent.change(screen.getByLabelText('QA evidence links (required to sign off)'), {
    target: { value: ' https://example.com/qa ,\n ' },
  });

  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Submit verdict' }));
  });

  expect(qaReview).toHaveBeenCalledWith('COM-1', {
    verdict: 'pass',
    findings: '',
    evidence: ['https://example.com/qa'],
    submission_token: 'submitted:criteria-revision',
  });
  expect(state.refreshBacklog).toHaveBeenCalledTimes(2);
  expect(vi.mocked(getAllStorySpecs).mock.calls.length).toBe(2);
  expect(screen.queryByRole('button', { name: 'Submit verdict' })).toBe(null);
});

it('shows the recorded pass, reviewer, and findings fallback in the QA ledger', async () => {
  vi.mocked(getAllStorySpecs).mockResolvedValue([
    spec('COM-3', {
      qa_verdict: 'pass',
      qa_reviewer: 'Maya',
      qa_reviewed_at: 'invalid date',
    }),
  ]);

  await renderPage();

  const entry = within(screen.getByRole('listitem'));
  expect(entry.getByText('COM-3')).toBeTruthy();
  expect(entry.getByText('Pass')).toBeTruthy();
  expect(entry.getByText('Reviewer: Maya')).toBeTruthy();
  expect(entry.getByText('Reviewed: —')).toBeTruthy();
  expect(entry.getByText('No findings.')).toBeTruthy();
});
