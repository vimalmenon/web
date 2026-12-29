import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getBacklog, type BacklogItem } from '../lib/helios';
import Epics, { SEARCH_DEBOUNCE_MS } from './Epics';

vi.mock('../lib/helios', () => ({ getBacklog: vi.fn() }));

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

beforeEach(() => {
  vi.mocked(getBacklog).mockReset();
});

const recentIso = new Date(Date.now() - 2 * 86_400_000).toISOString();

function makeItem(identifier: string, fields: Partial<BacklogItem> = {}): BacklogItem {
  return {
    identifier,
    title: `Story ${identifier}`,
    state: 'Todo',
    priority: 2,
    assignee: null,
    parent: null,
    url: null,
    description: null,
    labels: [],
    created_at: recentIso,
    ...fields,
  };
}

const analyticsEpic = makeItem('COM-1', {
  title: 'Analytics dashboard',
  description: 'Build revenue charts for analytics',
  state: 'In Progress',
  priority: 1,
});
const billingEpic = makeItem('COM-3', {
  title: 'Billing flow',
  description: 'Improve invoice exports',
  state: 'Done',
  priority: 2,
});
const fixtures = [
  analyticsEpic,
  makeItem('COM-11', { parent: 'COM-1' }),
  billingEpic,
  makeItem('COM-31', { parent: 'COM-3' }),
];

function LocationProbe() {
  return <output aria-label="Current search">{useLocation().search}</output>;
}

function renderAt(path = '/stories/epics', items = fixtures) {
  vi.mocked(getBacklog).mockResolvedValueOnce(items);
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Epics />
      <LocationProbe />
    </MemoryRouter>
  );
}

const searchInput = () => screen.getByRole('textbox', { name: 'Search epics' });
const currentSearch = () => screen.getByLabelText('Current search').textContent ?? '';
const epicButton = (identifier: string) =>
  screen.findByRole('button', { name: new RegExp(`^${identifier}:`) });

describe('Epics search', () => {
  it('renders a labeled search input with a leading icon, clear button and shortcut hint', async () => {
    const { container } = renderAt();
    await epicButton('COM-1');

    const input = searchInput();
    expect(input).toHaveAttribute('placeholder', 'Search epics by title, description, or ID...');
    expect(input).toHaveAttribute('aria-keyshortcuts', 'Meta+K Control+K');
    expect(container.querySelector('svg.lucide-search')).toBeTruthy();
    expect(screen.getByText(/to search/)).toBeInTheDocument();
    expect(input.closest('.relative')?.className).toContain('w-full');
    expect(input.closest('.relative')?.className).toContain('sm:max-w-md');

    fireEvent.change(input, { target: { value: 'billing' } });
    expect(screen.getByRole('button', { name: 'Clear Search epics' })).toBeInTheDocument();
  });

  it('debounces search by 300ms, filters across title/description/ID, highlights matches and persists q', async () => {
    expect(SEARCH_DEBOUNCE_MS).toBe(300);
    const timeoutSpy = vi.spyOn(globalThis, 'setTimeout');
    renderAt();
    await epicButton('COM-1');

    fireEvent.change(searchInput(), { target: { value: 'billing' } });
    expect(timeoutSpy).toHaveBeenCalledWith(expect.any(Function), 300);
    expect(screen.getByText('Searching...')).toBeInTheDocument();

    await waitFor(() => expect(currentSearch()).toContain('q=billing'));
    await waitFor(() => expect(screen.getByText('Showing 1 of 2 epics')).toBeInTheDocument());
    expect(screen.getByRole('button', { name: /COM-3: Billing flow/ })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /COM-1:/ })).not.toBeInTheDocument();
    expect(screen.getByText('Billing', { selector: 'mark' })).toBeInTheDocument();
    expect(screen.getByText('Active filters: 1')).toBeInTheDocument();
    expect(screen.getByTestId('epics-result-announcement')).toHaveTextContent(
      '1 epic found with 1 active filter'
    );

    fireEvent.change(searchInput(), { target: { value: 'invoice' } });
    await waitFor(() => expect(currentSearch()).toContain('q=invoice'));
    expect(screen.getByRole('button', { name: /COM-3: Billing flow/ })).toBeInTheDocument();
    expect(screen.getByText('invoice', { selector: 'mark' })).toBeInTheDocument();

    fireEvent.change(searchInput(), { target: { value: 'COM-1' } });
    await waitFor(() => expect(currentSearch()).toContain('q=COM-1'));
    await waitFor(() =>
      expect(screen.getByRole('button', { name: /Analytics dashboard/ })).toBeInTheDocument()
    );
    expect(screen.queryByRole('button', { name: /Billing flow/ })).not.toBeInTheDocument();
    expect(screen.getByText('COM-1', { selector: 'mark' })).toBeInTheDocument();
  });

  it('loads the search query from URL params on initial render', async () => {
    renderAt('/stories/epics?q=analytics');
    await epicButton('COM-1');

    expect(searchInput()).toHaveValue('analytics');
    expect(screen.getByText('Showing 1 of 2 epics')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /COM-1: Analytics dashboard/ })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /COM-3:/ })).not.toBeInTheDocument();
    expect(screen.getByText('analytics', { selector: 'mark' })).toBeInTheDocument();
  });

  it('clears the search input and URL query immediately with the clear button', async () => {
    renderAt('/stories/epics?q=billing');
    await epicButton('COM-3');
    expect(screen.getByText('Showing 1 of 2 epics')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Clear Search epics' }));

    expect(searchInput()).toHaveValue('');
    expect(currentSearch()).not.toContain('q=');
    await waitFor(() => expect(screen.getByText('Showing 2 of 2 epics')).toBeInTheDocument());
    expect(screen.getByText('Active filters: 0')).toBeInTheDocument();
  });

  it('shows a search-specific empty state with clear filters action', async () => {
    renderAt();
    await epicButton('COM-1');

    fireEvent.change(searchInput(), { target: { value: 'nomatch' } });
    await waitFor(() => expect(screen.getByText('No epics match "nomatch".')).toBeInTheDocument());
    expect(screen.getByText('Showing 0 of 2 epics')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
    await waitFor(() => expect(screen.getByText('Showing 2 of 2 epics')).toBeInTheDocument());
    expect(searchInput()).toHaveValue('');
  });

  it('focuses the search input with Cmd+K and Ctrl+K', async () => {
    renderAt();
    await epicButton('COM-1');
    const input = searchInput();

    input.blur();
    fireEvent.keyDown(window, { key: 'k', metaKey: true });
    expect(input).toHaveFocus();

    input.blur();
    fireEvent.keyDown(window, { key: 'K', ctrlKey: true });
    expect(input).toHaveFocus();
  });
});
