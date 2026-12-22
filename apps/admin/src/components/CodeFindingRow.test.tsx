import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import CodeFindingRow from './CodeFindingRow';
import type { CodeFinding } from '../lib/helios';

const baseFinding: CodeFinding = {
  id: 'cf-111111111111',
  fingerprint: 'fp-1',
  rule_id: 'missing-pytest-gate',
  category: 'missing-test',
  severity: 'high',
  repo: 'micro-army',
  unit_id: 'micro-army:services/hestia/src/example.py',
  file: 'services/hestia/src/example.py',
  line: 42,
  title: 'Missing pytest gate for new helper',
  evidence: 'New helper has no targeted pytest coverage.',
  what_to_fix: 'Add a focused pytest test for the helper.',
  suggested_ticket_title: 'Add pytest coverage for the helper',
  suggested_ticket_description: 'Cover the helper with targeted tests.',
  status: 'pending',
  created_identifier: null,
  dismiss_reason: '',
  sweep_run_id: 'sweep-1',
  first_seen_at: '2026-12-23T04:00:00Z',
  last_seen_at: '2026-12-23T04:00:00Z',
  seen_count: 1,
  created_at: '2026-12-23T04:00:00Z',
  updated_at: '2026-12-23T04:00:00Z',
};

afterEach(cleanup);

describe('CodeFindingRow', () => {
  it('renders title, rule, location, badges, evidence and suggested ticket', () => {
    render(<CodeFindingRow finding={baseFinding} onApprove={vi.fn()} onDismiss={vi.fn()} />);
    expect(screen.getByText('Missing pytest gate for new helper')).toBeTruthy();
    expect(screen.getAllByText('missing-pytest-gate').length).toBeGreaterThan(0);
    expect(screen.getByText('micro-army:services/hestia/src/example.py:42')).toBeTruthy();
    expect(screen.getAllByText('high').length).toBeGreaterThan(0);
    expect(screen.getAllByText('missing-test').length).toBeGreaterThan(0);
    expect(screen.getByText(/New helper has no targeted pytest coverage/)).toBeTruthy();
    expect(screen.getByText(/Add pytest coverage for the helper/)).toBeTruthy();
  });

  it('calls onApprove with the finding id and disables actions while busy', () => {
    const onApprove = vi.fn();
    const { rerender } = render(
      <CodeFindingRow finding={baseFinding} onApprove={onApprove} onDismiss={vi.fn()} />
    );
    fireEvent.click(screen.getByRole('button', { name: 'Approve' }));
    expect(onApprove).toHaveBeenCalledWith('cf-111111111111');

    rerender(
      <CodeFindingRow finding={baseFinding} busy onApprove={onApprove} onDismiss={vi.fn()} />
    );
    expect((screen.getByRole('button', { name: 'Approving…' }) as HTMLButtonElement).disabled).toBe(
      true
    );
  });

  it('confirms dismissal with a reason and supports cancel', () => {
    const onDismiss = vi.fn();
    render(<CodeFindingRow finding={baseFinding} onApprove={vi.fn()} onDismiss={onDismiss} />);
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }));
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByLabelText('Dismiss reason')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }));
    fireEvent.change(screen.getByLabelText('Dismiss reason'), {
      target: { value: 'tracked elsewhere' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Confirm dismiss' }));
    expect(onDismiss).toHaveBeenCalledWith('cf-111111111111', 'tracked elsewhere');
  });

  it('shows created identifier for approved findings and reason for dismissed ones', () => {
    const { rerender } = render(
      <CodeFindingRow
        finding={{ ...baseFinding, status: 'approved', created_identifier: 'COM-888' }}
        onApprove={vi.fn()}
        onDismiss={vi.fn()}
      />
    );
    expect(screen.getByText('Created COM-888')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Approve' })).toBeNull();

    rerender(
      <CodeFindingRow
        finding={{
          ...baseFinding,
          status: 'dismissed',
          dismiss_reason: 'intentional',
          category: 'bug-risk',
        }}
        onApprove={vi.fn()}
        onDismiss={vi.fn()}
      />
    );
    expect(screen.getByText('Dismissed: intentional')).toBeTruthy();
    expect(screen.getByText('bug-risk')).toBeTruthy();
  });
});
