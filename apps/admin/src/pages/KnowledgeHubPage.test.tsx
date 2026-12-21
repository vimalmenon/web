import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { listHubKnowledge, publishHubKnowledge } from '../lib/hubKnowledge';
import type { HubKnowledgeItem } from '../lib/hubKnowledge';
import KnowledgeHubPage from './KnowledgeHubPage';

vi.mock('../lib/hubKnowledge', () => ({
  listHubKnowledge: vi.fn(),
  publishHubKnowledge: vi.fn(),
}));

const existingItem = {
  id: 'existing',
  title: 'Review Runbook',
  content: 'Review the checklist.',
  tags: ['Design', 'Process'],
  author: 'Elara',
  created_at: '2026-01-01',
  updated_at: '2026-01-02T13:00:00Z',
};
const newItem = { id: 'new', title: 'New Runbook', created_at: '2026-01-03T13:00:00Z' };

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((settle) => {
    resolve = settle;
  });
  return { promise, resolve };
}

function fillForm(tags = '') {
  fireEvent.change(screen.getByLabelText('Title'), { target: { value: '  New Runbook  ' } });
  fireEvent.change(screen.getByLabelText('Content'), { target: { value: '  Steps  ' } });
  fireEvent.change(screen.getByLabelText('Tags'), { target: { value: tags } });
}

describe('KnowledgeHubPage', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(listHubKnowledge).mockResolvedValue([]);
  });

  afterEach(cleanup);

  it('shows loading before rendering item details and toggling content', async () => {
    const pending = deferred<HubKnowledgeItem[]>();
    vi.mocked(listHubKnowledge).mockReturnValueOnce(pending.promise);
    render(<KnowledgeHubPage />);

    expect(screen.getByRole('status', { name: 'Loading knowledge items' })).toBeTruthy();
    expect(screen.queryByRole('list')).toBeNull();
    await act(async () => pending.resolve([existingItem]));

    const toggle = screen.getByRole('button', { name: 'Show content for Review Runbook' });
    expect(screen.getByText('Review Runbook')).toBeTruthy();
    expect(screen.getByText('Design')).toBeTruthy();
    expect(screen.getByText('Process')).toBeTruthy();
    expect(screen.getByText('By Elara')).toBeTruthy();
    expect(screen.getByText('Updated 2026-01-02')).toBeTruthy();
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByText(existingItem.content)).toBeNull();

    fireEvent.click(toggle);
    expect(screen.getByRole('button', { name: 'Hide content for Review Runbook' })).toBe(toggle);
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByText(existingItem.content).id).toBe(toggle.getAttribute('aria-controls'));

    fireEvent.click(toggle);
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByText(existingItem.content)).toBeNull();
  });

  it('shows an empty note when no knowledge has been published', async () => {
    render(<KnowledgeHubPage />);

    expect(
      await screen.findByText('No hub knowledge yet. Publish the first item below.')
    ).toBeTruthy();
  });

  it('shows the load error and retries the list request', async () => {
    vi.mocked(listHubKnowledge)
      .mockRejectedValueOnce(new Error('Knowledge is unavailable'))
      .mockResolvedValueOnce([existingItem]);
    render(<KnowledgeHubPage />);

    const alert = await screen.findByRole('alert');
    expect(within(alert).getByText('Knowledge is unavailable')).toBeTruthy();
    fireEvent.click(within(alert).getByRole('button', { name: 'Retry' }));

    expect(await screen.findByText('Review Runbook')).toBeTruthy();
    expect(listHubKnowledge).toHaveBeenCalledTimes(2);
  });

  it('publishes the trimmed payload and prepends the item without reloading', async () => {
    vi.mocked(listHubKnowledge).mockResolvedValueOnce([existingItem]);
    const pending = deferred<HubKnowledgeItem>();
    vi.mocked(publishHubKnowledge).mockReturnValueOnce(pending.promise);
    render(<KnowledgeHubPage />);
    await screen.findByText('Review Runbook');
    fillForm('Design, Accessibility');

    fireEvent.click(screen.getByRole('button', { name: 'Publish' }));
    const submit = screen.getByRole<HTMLButtonElement>('button', { name: 'Publishing…' });
    expect(submit.disabled).toBe(true);
    expect(submit.getAttribute('aria-busy')).toBe('true');
    expect(publishHubKnowledge).toHaveBeenCalledWith({
      title: 'New Runbook',
      content: 'Steps',
      tags: ['Design', 'Accessibility'],
    });

    await act(async () => pending.resolve(newItem));

    const [first, second] = screen.getAllByRole('listitem');
    expect(within(first).getByText('New Runbook')).toBeTruthy();
    expect(within(first).getByText('No tags')).toBeTruthy();
    expect(within(first).getByText('By Unknown author')).toBeTruthy();
    expect(within(first).getByText('Updated 2026-01-03')).toBeTruthy();
    expect(within(second).getByText('Review Runbook')).toBeTruthy();
    expect(listHubKnowledge).toHaveBeenCalledTimes(1);
    for (const label of ['Title', 'Content', 'Tags']) {
      expect(screen.getByLabelText<HTMLInputElement | HTMLTextAreaElement>(label).value).toBe('');
    }
    expect(screen.getByRole('status').textContent).toBe('Published New Runbook.');
  });

  it('preserves form values and retries after a publish failure', async () => {
    vi.mocked(publishHubKnowledge)
      .mockRejectedValueOnce(new Error('title already exists'))
      .mockResolvedValueOnce(newItem);
    render(<KnowledgeHubPage />);
    await screen.findByText(/No hub knowledge yet/);
    fillForm();
    fireEvent.click(screen.getByRole('button', { name: 'Publish' }));

    const alert = await screen.findByRole('alert');
    expect(within(alert).getByText('title already exists')).toBeTruthy();
    expect(screen.getByLabelText<HTMLInputElement>('Title').value).toBe('  New Runbook  ');
    fireEvent.click(within(alert).getByRole('button', { name: 'Retry' }));

    expect(await screen.findByText('New Runbook')).toBeTruthy();
    expect(vi.mocked(publishHubKnowledge).mock.calls).toEqual([
      [{ title: 'New Runbook', content: 'Steps', tags: [] }],
      [{ title: 'New Runbook', content: 'Steps', tags: [] }],
    ]);
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Publish' }).disabled).toBe(false);
  });

  it('keeps a published item when a pending browse request returns older data', async () => {
    const pending = deferred<HubKnowledgeItem[]>();
    vi.mocked(listHubKnowledge).mockReturnValueOnce(pending.promise);
    vi.mocked(publishHubKnowledge).mockResolvedValueOnce(newItem);
    render(<KnowledgeHubPage />);
    fillForm();

    fireEvent.click(screen.getByRole('button', { name: 'Publish' }));
    await screen.findByText('Published New Runbook.');
    await act(async () => pending.resolve([existingItem]));

    expect(screen.getByText('New Runbook')).toBeTruthy();
    expect(screen.getByText('Review Runbook')).toBeTruthy();
  });

  it('requires a title before publishing', async () => {
    render(<KnowledgeHubPage />);
    await screen.findByText(/No hub knowledge yet/);

    fireEvent.click(screen.getByRole('button', { name: 'Publish' }));

    expect(within(screen.getByRole('alert')).getByText('Title is required.')).toBeTruthy();
    expect(publishHubKnowledge).not.toHaveBeenCalled();
  });
});
