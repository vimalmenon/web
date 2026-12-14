import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import ScopeDiffView, { type ScopeSnapshot } from './ScopeDiffView';

afterEach(cleanup);

function snap(scope_text: string, in_scope: string[], out_of_scope: string[]): ScopeSnapshot {
  return { scope_text, in_scope, out_of_scope };
}

describe('ScopeDiffView', () => {
  it('shows added and removed in-scope items with text labels', () => {
    render(
      <ScopeDiffView
        current={snap('Current scope text', ['alpha', 'shared'], [])}
        proposed={snap('Current scope text', ['shared', 'gamma'], [])}
      />
    );

    expect(screen.getByText('Current scope')).toBeTruthy();
    expect(screen.getByText('Proposed scope')).toBeTruthy();
    expect(screen.getAllByText(/Added/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Removed/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/alpha/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/shared/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/gamma/).length).toBeGreaterThan(0);
  });

  it('shows a Modified badge when the scope text changes', () => {
    render(
      <ScopeDiffView
        current={snap('Current scope text', [], [])}
        proposed={snap('Proposed scope text', [], [])}
      />
    );

    expect(screen.getAllByText('Modified').length).toBeGreaterThan(0);
  });

  it('shows an empty state when nothing changed', () => {
    const snapshot = snap('Same scope text', ['a'], ['x']);
    render(<ScopeDiffView current={snapshot} proposed={snapshot} />);

    expect(screen.getByText('No changes')).toBeTruthy();
    expect(screen.queryByText('Modified')).toBe(null);
  });

  it('shows added and removed out-of-scope items', () => {
    render(
      <ScopeDiffView
        current={snap('Scope text', [], ['omega'])}
        proposed={snap('Scope text', [], ['sigma'])}
      />
    );

    expect(screen.getAllByText(/omega/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/sigma/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Added/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Removed/).length).toBeGreaterThan(0);
  });
});
