import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { AgentSelfImprovementOutcomes } from './AgentSelfImprovementOutcomes';
import type { AgentOutcome } from '../lib/agentSelfImprovement';

afterEach(cleanup);

const outcome: AgentOutcome = {
  id: 'outcome-1',
  agent_id: 'oracle',
  source: 'admin-feedback',
  signal: 'rejected',
  story_id: 'COM-1234',
  timestamp: '2026-12-30T10:00:00+00:00',
  evidence: 'Quality gate feedback',
  evidence_url: null,
  evidence_links: ['https://admin.completeautomate.com/stories/COM-1234'],
  details: {},
};

describe('AgentSelfImprovementOutcomes', () => {
  it('renders ErrorNote for an error state', () => {
    render(<AgentSelfImprovementOutcomes outcomes={[]} error="Unable to load outcomes" />);
    expect(screen.getByRole('alert').textContent).toContain('Unable to load outcomes');
    expect(screen.queryByText('No recent outcomes for this agent yet.')).toBeNull();
  });

  it('renders EmptyNote for the empty failures/outcomes state', () => {
    render(<AgentSelfImprovementOutcomes outcomes={[]} />);
    expect(screen.getByText('No recent outcomes for this agent yet.')).toBeTruthy();
  });

  it('renders outcomes with shared Card and Badge primitives', () => {
    render(<AgentSelfImprovementOutcomes outcomes={[outcome]} />);
    expect(screen.getByText('rejected')).toBeTruthy();
    expect(screen.getByText('admin-feedback')).toBeTruthy();
    expect(screen.getByText('COM-1234')).toBeTruthy();
    expect(screen.getByText('Quality gate feedback')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Evidence link 1' })).toBeTruthy();
  });
});
