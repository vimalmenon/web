import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { ErrorNote as DirectErrorNote } from './ErrorNote';
import { ErrorNote } from './index';

beforeAll(() => {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation((q) => ({
      matches: false,
      media: q,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
});

afterEach(cleanup);

describe('ErrorNote', () => {
  it('re-exports the same ErrorNote implementation from the UI barrel', () => {
    expect(DirectErrorNote).toBe(ErrorNote);
  });

  it.each([
    ['omitted children', {}],
    ['null', { children: null }],
    ['an empty string', { children: '' }],
    ['whitespace', { children: ' \n\t ' }],
    ['an empty array', { children: [] }],
    ['a nested array of blank children', { children: [false, [null, ' ']] }],
    ['a boolean', { children: true }],
  ])('renders a fallback message for %s', (_, props) => {
    render(<ErrorNote {...props} />);

    expect(screen.getByRole('alert').textContent).toBe('Something went wrong. Please try again.');
  });

  it('preserves non-empty nodes in nested arrays', () => {
    render(
      <ErrorNote>{[null, [' ', <strong key="message">0 failures recovered.</strong>]]}</ErrorNote>
    );

    expect(screen.getByRole('alert').textContent?.trim()).toBe('0 failures recovered.');
    expect(screen.getByText('0 failures recovered.').tagName).toBe('STRONG');
  });

  it('appends custom classes without removing the default danger styling', () => {
    render(<ErrorNote className="my-custom-class">Could not load.</ErrorNote>);

    const { classList } = screen.getByRole('alert');
    expect(Array.from(classList)).toEqual(
      expect.arrayContaining(['my-custom-class', 'border-danger', 'bg-danger/5', 'text-danger'])
    );
  });

  it('renders without a retry button when onRetry is not provided', () => {
    render(<ErrorNote>Could not reach the product-owner backend.</ErrorNote>);

    const alert = screen.getByRole('alert');
    expect(alert.getAttribute('role')).toBe('alert');
    expect(alert.getAttribute('aria-live')).toBe('assertive');
    expect(alert.textContent).toContain('Could not reach the product-owner backend.');
    expect(screen.queryByRole('button', { name: 'Retry' })).toBeNull();
  });

  it('renders and invokes the retry callback', () => {
    const onRetry = vi.fn();

    render(<ErrorNote onRetry={onRetry}>Could not reach the product-owner backend.</ErrorNote>);

    expect(screen.getByRole('alert').textContent).toContain(
      'Could not reach the product-owner backend.'
    );
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(onRetry.mock.calls.length).toBe(1);
  });

  it('keeps the existing DOM unchanged when no secondary action is passed', () => {
    render(<ErrorNote onRetry={() => undefined}>Could not load.</ErrorNote>);

    const alert = screen.getByRole('alert');
    const retry = screen.getByRole('button', { name: 'Retry' });
    expect(retry.parentElement).toBe(alert);
    expect(alert.querySelectorAll('a')).toHaveLength(0);
  });

  it('renders a secondary action alongside retry when provided', () => {
    const onRetry = vi.fn();

    render(
      <ErrorNote onRetry={onRetry} secondaryAction={<a href="/stories/backlog">Back to backlog</a>}>
        Could not load the story.
      </ErrorNote>
    );

    expect(screen.getByRole('link', { name: 'Back to backlog' }).getAttribute('href')).toBe(
      '/stories/backlog'
    );
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(onRetry.mock.calls.length).toBe(1);
  });

  it('renders a secondary action without a retry button when onRetry is omitted', () => {
    render(
      <ErrorNote secondaryAction={<a href="/agents">Open AI Team</a>}>
        Could not load the agent.
      </ErrorNote>
    );

    expect(screen.getByRole('link', { name: 'Open AI Team' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Retry' })).toBeNull();
  });
});
