import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BacklogReadinessView } from './BacklogReadinessView';
import { getBurndown, type BacklogItem } from '../lib/helios';

vi.mock('../lib/helios', () => ({
  getBurndown: vi.fn(),
}));

vi.mock('../pages/ReadinessPage', () => ({
  BurndownCard: ({
    loading,
    error,
    onSelect,
    onRetry,
  }: {
    loading: boolean;
    error: string | null;
    onSelect: (start: string | null, preset: string) => void;
    onRetry: () => void;
  }) => (
    <div data-testid="burndown-card">
      <span>
        {loading ? 'burndown-loading' : error ? `burndown-error:${error}` : 'burndown-ready'}
      </span>
      <button type="button" onClick={() => onSelect('2026-01-01', 'custom')}>
        select-window
      </button>
      <button type="button" onClick={onRetry}>
        retry-burndown
      </button>
    </div>
  ),
}));

afterEach(cleanup);

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getBurndown).mockResolvedValue({
    empty: true,
    remaining: 0,
    total: 0,
    points: [],
    start: null,
    end: null,
    completed: 0,
  } as never);
});

function story(identifier: string, overrides: Partial<BacklogItem> = {}): BacklogItem {
  return {
    identifier,
    title: `Story ${identifier}`,
    state: 'Todo',
    priority: 2,
    assignee: null,
    parent: 'EPIC-1',
    url: null,
    labels: [],
    ...overrides,
  };
}

describe('BacklogReadinessView', () => {
  it('renders summary cards, columns and coverage gaps', async () => {
    const items = [
      story('COM-1', { state: 'Backlog', priority: 1 }),
      story('COM-2', { state: 'Ready', priority: 2 }),
      story('COM-3', { state: 'Blocked', priority: 3 }),
      story('EPIC-1', { title: 'Epic 1', state: 'Done', description: 'Acceptance criteria' }),
    ];
    render(<BacklogReadinessView items={items} />);
    await waitFor(() => expect(screen.getByTestId('burndown-card')).toBeTruthy());
    expect(screen.getByText('Ready vs blocked')).toBeTruthy();
    expect(screen.getByText('Coverage gaps')).toBeTruthy();
    expect(screen.getByText('Story COM-1')).toBeTruthy();
    expect(screen.getByText('Story COM-2')).toBeTruthy();
    expect(screen.getByText('Story COM-3')).toBeTruthy();
  });

  it('shows empty columns and empty coverage note', async () => {
    render(<BacklogReadinessView items={[]} />);
    await waitFor(() => expect(screen.getByTestId('burndown-card')).toBeTruthy());
    expect(screen.getAllByText('Empty').length).toBeGreaterThan(0);
    expect(screen.getByText(/No coverage gaps/)).toBeTruthy();
  });

  it('calls onMove with action target state', async () => {
    const onMove = vi.fn().mockResolvedValue(undefined);
    render(<BacklogReadinessView items={[story('COM-1', { state: 'Backlog' })]} onMove={onMove} />);
    await waitFor(() => expect(screen.getByTestId('burndown-card')).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: 'Mark ready' }));
    expect(onMove).toHaveBeenCalledWith('COM-1', 'Ready');
  });

  it('calls onMove for Block action', async () => {
    const onMove = vi.fn().mockResolvedValue(undefined);
    render(<BacklogReadinessView items={[story('COM-1', { state: 'Ready' })]} onMove={onMove} />);
    await waitFor(() => expect(screen.getByTestId('burndown-card')).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: 'Block' }));
    expect(onMove).toHaveBeenCalledWith('COM-1', 'Blocked');
  });

  it('hides move buttons when onMove is absent', async () => {
    render(<BacklogReadinessView items={[story('COM-1', { state: 'Backlog' })]} />);
    await waitFor(() => expect(screen.getByTestId('burndown-card')).toBeTruthy());
    expect(screen.queryByRole('button', { name: 'Mark ready' })).toBeNull();
  });

  it('disables move buttons when moving', async () => {
    const onMove = vi.fn();
    render(
      <BacklogReadinessView items={[story('COM-1', { state: 'Backlog' })]} onMove={onMove} moving />
    );
    await waitFor(() => expect(screen.getByTestId('burndown-card')).toBeTruthy());
    const button = screen.getByRole('button', { name: 'Mark ready' }) as HTMLButtonElement;
    expect(button.disabled).toBe(true);
  });

  it('shows burndown error and maps date errors', async () => {
    vi.mocked(getBurndown).mockRejectedValue(new Error('Invalid start date.'));
    render(<BacklogReadinessView items={[]} />);
    await waitFor(() =>
      expect(screen.getByText('burndown-error:Invalid start date.')).toBeTruthy()
    );
  });

  it('shows generic burndown error for other failures', async () => {
    vi.mocked(getBurndown).mockRejectedValue(new Error('boom'));
    render(<BacklogReadinessView items={[]} />);
    await waitFor(() =>
      expect(
        screen.getByText('burndown-error:Could not reach the product-owner backend.')
      ).toBeTruthy()
    );
  });

  it('refetches burndown for selected window and retry', async () => {
    render(<BacklogReadinessView items={[]} />);
    await waitFor(() => expect(screen.getByText('burndown-ready')).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: 'select-window' }));
    await waitFor(() => expect(getBurndown).toHaveBeenCalledWith({ start: '2026-01-01' }));
    fireEvent.click(screen.getByRole('button', { name: 'retry-burndown' }));
    await waitFor(() => expect(getBurndown).toHaveBeenCalledTimes(3));
  });
});
