import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  askProfileProgress,
  getProfileProgressFeed,
  recordProfileProgressFeed,
  type ProfileProgressAnswer,
  type ProfileProgressFeedItem,
} from '../lib/oracle';
import ProfileProgressPanel from './ProfileProgressPanel';

vi.mock('../lib/oracle', () => ({
  askProfileProgress: vi.fn(),
  getProfileProgressFeed: vi.fn(),
  recordProfileProgressFeed: vi.fn(),
}));

const profile = 'vimalmenon';
const storyUrl = (id: string) => `https://linear.app/team/issue/${id}`;
const prUrl = 'https://github.com/example/web/pull/1';
const feed: ProfileProgressFeedItem = {
  profile,
  generated_at: '2026-12-22T00:00:00Z',
  rollup_available: true,
  rollup_stale: false,
  counts: { done: 7, total: 20, features: [{ feature: 'SE0', done: 3, total: 5 }] },
  moved: [{ identifier: 'COM-1', title: 'Ship scope', state: 'Done', url: storyUrl('COM-1') }],
  blocked: [
    {
      identifier: 'COM-2',
      title: 'Update filters',
      state: 'Blocked',
      blocked_by: ['COM-4', 'COM-5'],
      url: storyUrl('COM-2'),
    },
  ],
  next: [
    {
      identifier: 'COM-3',
      title: 'Add report',
      state: 'Todo',
      priority: 2,
      url: storyUrl('COM-3'),
    },
  ],
  summary: 'Scope shipped; filters are waiting.',
  citations: [{ kind: 'pr', url: prUrl }],
};
const question = 'what progress did we make?';
const answer: ProfileProgressAnswer = {
  profile,
  question,
  grounded: true,
  rollup_available: true,
  rollup_stale: false,
  counts: { done: 10, total: 28, features: [{ feature: 'HE0', done: 8, total: 11 }] },
  answer: 'Scope and reporting moved forward.',
  citations: [{ kind: 'story', identifier: 'COM-8', title: 'Reporting', url: storyUrl('COM-8') }],
  feed,
};

function chat() {
  return within(screen.getByRole('region', { name: 'Progress chat' }));
}

function ask(text: string) {
  fireEvent.change(chat().getByLabelText('Ask about progress'), { target: { value: text } });
  fireEvent.click(chat().getByRole('button', { name: 'Ask' }));
}

function expectExternalLink(container: ReturnType<typeof within>, name: string, url: string) {
  expect(container.getByRole('link', { name })).toHaveAttribute('href', url);
  expect(container.getByRole('link', { name })).toHaveAttribute('target', '_blank');
  expect(container.getByRole('link', { name })).toHaveAttribute('rel', 'noopener noreferrer');
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(getProfileProgressFeed).mockResolvedValue({ items: [feed], latest: feed });
});

afterEach(cleanup);

describe('ProfileProgressPanel', () => {
  it('renders the latest scoped feed, its supplied counts, stories and PR citation', async () => {
    render(<ProfileProgressPanel profile={profile} />);

    expect(await screen.findByText(feed.summary)).toHaveAttribute('role', 'status');
    expect(screen.queryByText('Showing Vimal Menon')).not.toBeInTheDocument();
    expect(screen.getByText('7/20 done')).toBeInTheDocument();
    expect(screen.getByText('SE0 3/5 done')).toBeInTheDocument();
    for (const [name, title] of [
      ['COM-1', 'Ship scope'],
      ['COM-2', 'Update filters'],
      ['COM-3', 'Add report'],
    ]) {
      expectExternalLink(screen, name, storyUrl(name));
      expect(screen.getByText(title)).toBeInTheDocument();
    }
    expect(screen.getByText('Blocked · Blocked by COM-4, COM-5')).toBeInTheDocument();
    expect(screen.getByText('Todo · Priority 2')).toBeInTheDocument();
    expectExternalLink(screen, prUrl, prUrl);
  });

  it('marks stale or missing rollups and shows empty sections without linking unsafe URLs', async () => {
    vi.mocked(getProfileProgressFeed).mockResolvedValue({
      items: [],
      latest: {
        ...feed,
        rollup_stale: true,
        rollup_available: false,
        counts: null,
        moved: [],
        blocked: [],
        next: [],
        citations: [{ kind: 'epic', identifier: 'EP-1', url: 'javascript:alert(1)' }],
      },
    });
    render(<ProfileProgressPanel profile={profile} />);

    expect(await screen.findByText('Rollup stale')).toBeInTheDocument();
    expect(screen.getByText('Counts unavailable')).toBeInTheDocument();
    expect(screen.queryByText(/done$/i, { selector: 'p, li' })).not.toBeInTheDocument();
    expect(screen.getByText('Nothing moved yet.')).toBeInTheDocument();
    expect(screen.getByText('Nothing blocked.')).toBeInTheDocument();
    expect(screen.getByText('Nothing queued next.')).toBeInTheDocument();
    expect(screen.getByText('EP-1')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'EP-1' })).not.toBeInTheDocument();
  });

  it('shows loading, reports a load failure and retries', async () => {
    vi.mocked(getProfileProgressFeed).mockRejectedValueOnce(new Error('Feed unavailable'));
    render(<ProfileProgressPanel profile={profile} />);

    expect(screen.getByRole('status', { name: 'Loading' })).toBeInTheDocument();
    expect(await screen.findByRole('alert')).toHaveTextContent('Feed unavailable');
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText(feed.summary)).toBeInTheDocument();
    expect(getProfileProgressFeed).toHaveBeenNthCalledWith(2, profile);
  });

  it('generates a snapshot for an empty feed', async () => {
    vi.mocked(getProfileProgressFeed).mockResolvedValue({ items: [], latest: null });
    vi.mocked(recordProfileProgressFeed).mockResolvedValue(feed);
    render(<ProfileProgressPanel profile={profile} />);

    expect(await screen.findByText('No progress feed yet for vimalmenon.')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Generate feed' }));
    expect(recordProfileProgressFeed).toHaveBeenCalledWith(profile);
    expect(await screen.findByText(feed.summary)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Refresh feed' })).toBeEnabled();
  });

  it('keeps the latest snapshot after a refresh failure and replaces it on success', async () => {
    vi.mocked(recordProfileProgressFeed)
      .mockRejectedValueOnce(new Error('Refresh failed'))
      .mockResolvedValueOnce({ ...feed, summary: 'A newer snapshot.' });
    render(<ProfileProgressPanel profile={profile} />);

    fireEvent.click(await screen.findByRole('button', { name: 'Refresh feed' }));
    expect(screen.getByRole('button', { name: 'Refreshing…' })).toBeDisabled();
    expect(await screen.findByRole('alert')).toHaveTextContent('Refresh failed');
    expect(screen.getByText(feed.summary)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Refresh feed' }));
    expect(recordProfileProgressFeed).toHaveBeenNthCalledWith(2, profile);
    expect(await screen.findByText('A newer snapshot.')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('asks a trimmed question and renders the grounded answer with its own counts and citations', async () => {
    vi.mocked(askProfileProgress).mockResolvedValue(answer);
    render(<ProfileProgressPanel profile={profile} />);

    expect(chat().getByRole('button', { name: 'Ask' })).toBeDisabled();
    ask(`  ${question}  `);
    expect(askProfileProgress).toHaveBeenCalledWith(profile, question);
    expect(chat().getByRole('status', { name: 'Asking…' })).toBeInTheDocument();
    expect(chat().getByRole('button', { name: 'Ask' })).toBeDisabled();
    expect(chat().getByLabelText('Ask about progress')).toHaveValue('');

    expect(await chat().findByText(answer.answer)).toBeInTheDocument();
    expect(chat().getByText(question)).toBeInTheDocument();
    expect(chat().getByText('10/28 done')).toBeInTheDocument();
    expect(chat().getByText('HE0 8/11 done')).toBeInTheDocument();
    expectExternalLink(chat(), 'COM-8 Reporting', storyUrl('COM-8'));
    expect(chat().getByText(`Referenced feed: ${feed.generated_at}`)).toBeInTheDocument();
  });

  it('shows the ungrounded notice without borrowing counts from the feed', async () => {
    vi.mocked(askProfileProgress).mockResolvedValue({
      ...answer,
      grounded: false,
      rollup_available: false,
      error: 'rollup_unavailable',
      counts: null,
      citations: [],
      feed: null,
    });
    render(<ProfileProgressPanel profile={profile} />);
    await screen.findByText('SE0 3/5 done');
    ask(question);

    expect(await chat().findByText(/Not grounded.*rollup unavailable/)).toBeInTheDocument();
    expect(chat().queryByText(/\d+\/\d+ done/)).not.toBeInTheDocument();
  });

  it('marks stale answers and preserves earlier replies when another question fails', async () => {
    vi.mocked(askProfileProgress)
      .mockResolvedValueOnce({ ...answer, rollup_stale: true })
      .mockRejectedValueOnce(new Error('Unknown profile: vimalmenon'));
    render(<ProfileProgressPanel profile={profile} />);
    ask(question);
    expect(await chat().findByText('Rollup stale')).toBeInTheDocument();

    ask('What is next?');
    expect(await chat().findByRole('alert')).toHaveTextContent('Unknown profile: vimalmenon');
    expect(chat().getByText('What is next?')).toBeInTheDocument();
    expect(chat().getByText(answer.answer)).toBeInTheDocument();
  });

  it('isolates profile state when an earlier request finishes after switching', async () => {
    let resolveAnswer: (value: ProfileProgressAnswer) => void = () => undefined;
    vi.mocked(askProfileProgress).mockReturnValueOnce(
      new Promise((resolve) => {
        resolveAnswer = resolve;
      })
    );
    vi.mocked(getProfileProgressFeed)
      .mockResolvedValueOnce({ items: [feed], latest: feed })
      .mockResolvedValueOnce({ items: [], latest: null });
    const { rerender } = render(<ProfileProgressPanel profile={profile} />);
    await screen.findByText(feed.summary);
    ask(question);

    rerender(<ProfileProgressPanel profile="completeautomate" />);
    expect(
      await screen.findByText('No progress feed yet for completeautomate.')
    ).toBeInTheDocument();
    expect(getProfileProgressFeed).toHaveBeenNthCalledWith(2, 'completeautomate');
    await act(async () => resolveAnswer(answer));
    expect(screen.queryByText(feed.summary)).not.toBeInTheDocument();
    expect(chat().queryByText(question)).not.toBeInTheDocument();
    expect(chat().queryByText(answer.answer)).not.toBeInTheDocument();
  });
});
