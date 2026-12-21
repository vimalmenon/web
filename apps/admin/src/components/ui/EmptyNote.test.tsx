import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { EmptyNote } from './index';

afterEach(cleanup);

describe('EmptyNote', () => {
  it('renders a status region containing the empty-state text', () => {
    render(<EmptyNote>No stories match these filters.</EmptyNote>);

    const status = screen.getByRole('status');
    expect(status.tagName).toBe('P');
    expect(status.getAttribute('role')).toBe('status');
    expect(status.getAttribute('aria-live')).toBe('polite');
    expect(status.textContent).toBe('No stories match these filters.');
    expect(status.className).toContain('border-dashed');
  });

  it('renders fallback text when no message is supplied', () => {
    const { rerender } = render(<EmptyNote />);
    expect(screen.getByRole('status').textContent).toBe('Nothing here yet.');

    for (const children of [null, '', '  ']) {
      rerender(<EmptyNote>{children}</EmptyNote>);
      expect(screen.getByRole('status').textContent).toBe('Nothing here yet.');
    }
  });

  it('renders a status region with accessible actions when provided', () => {
    render(
      <EmptyNote actions={<button type="button">Clear filters</button>}>No stories found</EmptyNote>
    );

    const status = screen.getByRole('status');
    expect(status.tagName).toBe('DIV');
    expect(status.textContent).toContain('No stories found');
    const action = within(status).getByRole('button', { name: 'Clear filters' });
    expect(action).toBeTruthy();
  });

  it('renders a single action inside the status container below the message', () => {
    render(
      <EmptyNote action={<button type="button">Create story</button>}>No stories yet.</EmptyNote>
    );

    const status = screen.getByRole('status');
    const button = within(status).getByRole('button', { name: 'Create story' });
    const slot = status.querySelector('span');

    expect(status.tagName).toBe('DIV');
    expect(status.textContent).toBe('No stories yet.Create story');
    expect(status.firstChild?.nodeType).toBe(Node.TEXT_NODE);
    expect(status.firstChild?.nextSibling).toBe(slot);
    expect(button.parentElement).toBe(slot);
    expect(button.tabIndex).toBe(0);
  });

  it('preserves existing no-slot markup and actions prop', () => {
    const action = <button type="button">Create story</button>;
    const actions = <button type="button">Clear filters</button>;
    const { rerender } = render(<EmptyNote>No stories yet.</EmptyNote>);

    const noSlot = screen.getByRole('status');
    expect(noSlot.tagName).toBe('P');
    expect(noSlot.classList.contains('p-8')).toBe(true);
    expect(noSlot.querySelector('span')).toBeNull();

    rerender(<EmptyNote actions={actions}>No stories yet.</EmptyNote>);

    const withActions = screen.getByRole('status');
    expect(withActions.tagName).toBe('DIV');
    expect(withActions.classList.contains('p-4')).toBe(true);
    expect(within(withActions).getByRole('button', { name: 'Clear filters' }).parentElement).toBe(
      withActions.querySelector('span')
    );

    rerender(
      <EmptyNote action={action} actions={actions}>
        No stories yet.
      </EmptyNote>
    );

    const withBoth = screen.getByRole('status');
    const buttons = within(withBoth).getAllByRole('button');
    expect(Array.from(withBoth.querySelectorAll('span > button'))).toEqual(buttons);
    expect(buttons.map((button) => button.textContent)).toEqual(['Create story', 'Clear filters']);
  });

  it('exports EmptyNote from the UI index', () => {
    expect(typeof EmptyNote).toBe('function');
  });
});
