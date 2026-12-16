import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import ScopeDecisionTimeline from './ScopeDecisionTimeline';

const decision = {
  id: 'd1',
  request_id: 'r1',
  reviewer: 'reviewer@example.com',
  timestamp: '2026-12-15T10:00:00Z',
  decision: 'Approved',
  rationale: 'A very long rationale that should wrap instead of forcing horizontal scrolling.',
  from_status: 'Under Review',
  to_status: 'Approved',
};

describe('ScopeDecisionTimeline', () => {
  it('renders loading, errors, empty state, and decisions', () => {
    const { rerender } = render(<ScopeDecisionTimeline decisions={null} loading />);
    expect(screen.getByText('Loading')).toBeTruthy();
    rerender(<ScopeDecisionTimeline decisions={null} error onRetry={() => undefined} />);
    expect(screen.getByRole('alert')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Retry' })).toBeTruthy();
    rerender(<ScopeDecisionTimeline decisions={[]} />);
    expect(screen.getByText('No decisions yet.')).toBeTruthy();
    rerender(<ScopeDecisionTimeline decisions={[decision]} />);
    expect(screen.getByRole('list')).toBeTruthy();
    expect(screen.getByText('Approved')).toBeTruthy();
    expect(screen.getByText('reviewer@example.com')).toBeTruthy();
    expect(screen.getByText('Under Review → Approved')).toBeTruthy();
    expect(screen.getByText(decision.rationale).className).toContain('break-words');
  });
});
