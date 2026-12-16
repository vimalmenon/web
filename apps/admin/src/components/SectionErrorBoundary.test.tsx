import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import SectionErrorBoundary from './SectionErrorBoundary';

afterEach(cleanup);

describe('SectionErrorBoundary', () => {
  it('renders an error and retries the child', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    let shouldThrow = true;

    function Child() {
      if (shouldThrow) throw new Error('boom');
      return <span>child loaded</span>;
    }

    render(
      <SectionErrorBoundary title="Test">
        <Child />
      </SectionErrorBoundary>
    );

    expect(screen.getByText('Could not load the Test section.')).toBeTruthy();
    shouldThrow = false;
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(screen.getByText('child loaded')).toBeTruthy();
    errorSpy.mockRestore();
  });

  it('renders normal children', () => {
    render(
      <SectionErrorBoundary title="Test">
        <span>normal child</span>
      </SectionErrorBoundary>
    );

    expect(screen.getByText('normal child')).toBeTruthy();
  });
});
