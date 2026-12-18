import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { EmptyNote } from './index';

afterEach(cleanup);

describe('EmptyNote', () => {
  it('renders a status region containing the empty-state text', () => {
    render(<EmptyNote>No stories match these filters.</EmptyNote>);

    const status = screen.getByRole('status');
    expect(status.tagName).toBe('P');
    expect(status.textContent).toBe('No stories match these filters.');
    expect(status.className).toContain('border-dashed');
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
});
