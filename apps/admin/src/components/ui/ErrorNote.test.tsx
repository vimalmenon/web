import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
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
  it('renders without a retry button when onRetry is not provided', () => {
    render(<ErrorNote>Could not reach the product-owner backend.</ErrorNote>);

    expect(screen.getByRole('alert')).toBeTruthy();
    expect(screen.getByText('Could not reach the product-owner backend.')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Retry' })).toBeNull();
  });

  it('renders and invokes the retry callback', () => {
    const onRetry = vi.fn();

    render(<ErrorNote onRetry={onRetry}>Could not reach the product-owner backend.</ErrorNote>);

    expect(screen.getByRole('button', { name: 'Retry' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(onRetry.mock.calls.length).toBe(1);
  });
});
