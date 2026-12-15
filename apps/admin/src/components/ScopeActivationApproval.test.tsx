import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import ScopeActivationApproval from './ScopeActivationApproval';
import type { ScopeProfileActivationPreview } from '../lib/oracle';

const preview: ScopeProfileActivationPreview = {
  profile: 'vimalmenon',
  label: 'Vimal Menon',
  requires_confirmation: true,
  already_active: false,
  current_version: 2,
  current_scope: {
    scope_text: 'Current scope',
    in_scope: ['admin console'],
    out_of_scope: ['finance'],
  },
  proposed_scope: {
    scope_text: 'Proposed scope',
    in_scope: ['new work'],
    out_of_scope: ['finance', 'risk'],
  },
  diff: {
    changed: true,
    scope_text_changed: true,
    scope_text_unified: '-Current scope\n+Proposed scope',
    in_scope_added: ['new work'],
    in_scope_removed: ['admin console'],
    out_of_scope_added: ['risk'],
    out_of_scope_removed: [],
  },
  diff_hash: 'hash',
};

describe('ScopeActivationApproval', () => {
  afterEach(cleanup);

  it('renders the label, summary, before/after diff, and actions', () => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    render(<ScopeActivationApproval preview={preview} onConfirm={onConfirm} onCancel={onCancel} />);

    expect(screen.getByText('Confirm scope change — Vimal Menon')).toBeTruthy();
    expect(screen.getByText('Scope description changed')).toBeTruthy();
    expect(screen.getByText('+1 in scope')).toBeTruthy();
    expect(screen.getByText('−1 in scope')).toBeTruthy();
    expect(screen.getByText('+1 out of scope')).toBeTruthy();
    expect(screen.getAllByText('Current scope').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Proposed scope').length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole('button', { name: 'Confirm activation' }));
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onConfirm).toHaveBeenCalledOnce();
    expect(onCancel).toHaveBeenCalledOnce();
  });

  it('disables both actions while confirming', () => {
    render(
      <ScopeActivationApproval
        preview={preview}
        confirming
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
      />
    );

    expect(
      (screen.getByRole('button', { name: 'Activating…' }) as HTMLButtonElement).disabled
    ).toBe(true);
    expect((screen.getByRole('button', { name: 'Cancel' }) as HTMLButtonElement).disabled).toBe(
      true
    );
  });

  it('renders errors and unchanged summaries', () => {
    const unchanged = {
      ...preview,
      diff: {
        ...preview.diff,
        changed: false,
        scope_text_changed: false,
        in_scope_added: [],
        in_scope_removed: [],
        out_of_scope_added: [],
        out_of_scope_removed: [],
      },
    };
    render(
      <ScopeActivationApproval
        preview={unchanged}
        error="Activation failed"
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
      />
    );

    expect(screen.getByText('No scope changes')).toBeTruthy();
    expect(screen.getByRole('alert').textContent).toContain('Activation failed');
  });
});
