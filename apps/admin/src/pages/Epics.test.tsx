import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { getBacklog } from '../lib/helios';
import type { BacklogItem } from '../lib/helios';
import Epics from './Epics';

vi.mock('../lib/helios', () => ({ getBacklog: vi.fn() }));

afterEach(cleanup);
beforeEach(() => {
  vi.mocked(getBacklog).mockReset();
});

type TestItem = BacklogItem & {
  derived?: boolean;
  is_derived?: boolean;
  derived_from?: string | null;
};

function makeItem(identifier: string, fields: Partial<TestItem> = {}): TestItem {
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
    ...fields,
  };
}

const mainEpic = makeItem('COM-1', { title: 'First epic', state: 'In Progress', priority: 1 });
const otherEpic = makeItem('COM-3', { title: 'Second epic', state: 'Done', priority: 3 });
const child = makeItem('COM-2', {
  title: 'Child story',
  state: 'Todo',
  priority: 2,
  parent: 'COM-1',
});
const otherChild = makeItem('COM-8', {
  title: 'Second child',
  state: 'Done',
  priority: 3,
  parent: 'COM-3',
});
const derivedByParent = makeItem('COM-4', {
  title: 'Derived epic by parent',
  parent: 'COM-1',
});
const derivedChild = makeItem('COM-5', { title: 'Derived child', parent: 'COM-4' });
const derivedByFlag = makeItem('COM-6', { title: 'Derived epic by flag', derived: true });
const derivedFlagChild = makeItem('COM-7', { title: 'Derived flag child', parent: 'COM-6' });

function LocationProbe() {
  return <output aria-label="Current path">{useLocation().pathname}</output>;
}

function renderPage() {
  render(
    <MemoryRouter initialEntries={['/stories/epics']}>
      <Epics />
      <LocationProbe />
    </MemoryRouter>
  );
}

it('renders only main epics as collapsed disclosure buttons', async () => {
  vi.mocked(getBacklog).mockResolvedValueOnce([
    mainEpic,
    child,
    otherChild,
    derivedByParent,
    derivedChild,
    derivedByFlag,
    derivedFlagChild,
    otherEpic,
  ]);
  renderPage();

  const first = await screen.findByRole('button', { name: /COM-1: First epic/ });
  const second = screen.getByRole('button', { name: /COM-3: Second epic/ });
  for (const [button, identifier] of [
    [first, 'COM-1'],
    [second, 'COM-3'],
  ] as const) {
    expect(button.tagName).toBe('BUTTON');
    expect(button).toHaveAttribute('type', 'button');
    expect(button).toHaveAttribute('aria-expanded', 'false');
    expect(button).toHaveAttribute('aria-controls', `epic-region-${identifier}`);
    expect(button).toHaveClass('min-h-11', 'w-full', 'focus-visible:outline-2');
    expect(button.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  }
  expect(screen.queryByText(/Derived epic by parent/)).not.toBeInTheDocument();
  expect(screen.queryByText(/Derived epic by flag/)).not.toBeInTheDocument();
  expect(screen.queryByText('Child story')).not.toBeInTheDocument();
});

it('expands and collapses sub-stories in place without navigating', async () => {
  vi.mocked(getBacklog).mockResolvedValueOnce([mainEpic, child]);
  renderPage();
  const button = await screen.findByRole('button', { name: /COM-1: First epic/ });
  const path = screen.getByLabelText('Current path');

  fireEvent.click(button);
  expect(button).toHaveAttribute('aria-expanded', 'true');
  expect(button.querySelector('svg')).toHaveClass('rotate-90');
  const row = screen.getByText('Child story').closest('li');
  expect(row).toHaveClass('min-w-0', 'break-words');
  expect(row).toContainElement(screen.getByText('COM-2'));
  expect(row).toContainElement(screen.getByText('Todo'));
  const list = row?.parentElement;
  expect(list?.tagName).toBe('UL');
  expect(list).toHaveClass('ml-4', 'border-l', 'pl-3', 'min-w-0');
  const region = list?.parentElement;
  expect(region).toHaveAttribute('id', button.getAttribute('aria-controls'));
  expect(path).toHaveTextContent('/stories/epics');

  fireEvent.click(button);
  expect(button).toHaveAttribute('aria-expanded', 'false');
  expect(button.querySelector('svg')).not.toHaveClass('rotate-90');
  expect(region).not.toBeInTheDocument();
  expect(path).toHaveTextContent('/stories/epics');
});

it('unwraps a FastAPI ListResponse items payload', async () => {
  vi.mocked(getBacklog).mockResolvedValueOnce({ items: [mainEpic, child] } as never);
  renderPage();

  expect(await screen.findByRole('button', { name: /COM-1: First epic/ })).toBeInTheDocument();
});

it('shows loading and disables refresh while the request is pending', () => {
  vi.mocked(getBacklog).mockReturnValueOnce(new Promise(() => {}));
  renderPage();

  expect(getBacklog).toHaveBeenCalledOnce();
  expect(screen.getByText('Loading')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Refresh' })).toBeDisabled();
});

it('retries an error to the empty state, then loads epics on refresh', async () => {
  vi.mocked(getBacklog)
    .mockRejectedValueOnce(new Error('Unavailable'))
    .mockResolvedValueOnce([derivedByFlag, derivedFlagChild])
    .mockResolvedValueOnce([mainEpic, child]);
  renderPage();

  const alert = within(await screen.findByRole('alert'));
  expect(alert.getByText('Could not load main stories.')).toBeInTheDocument();
  fireEvent.click(alert.getByRole('button', { name: 'Retry' }));
  expect(await screen.findByText(/^No main stories with sub-stories yet/)).toBeInTheDocument();
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();

  const refresh = screen.getByRole('button', { name: 'Refresh' });
  await waitFor(() => expect(refresh).toBeEnabled());
  fireEvent.click(refresh);
  expect(await screen.findByRole('button', { name: /COM-1: First epic/ })).toBeInTheDocument();
  expect(getBacklog).toHaveBeenCalledTimes(3);
});
