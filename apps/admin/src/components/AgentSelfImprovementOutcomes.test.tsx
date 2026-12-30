import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { AgentSelfImprovementOutcomes } from './AgentSelfImprovementOutcomes';
import type { AgentOutcome } from '../lib/agentSelfImprovement';
import type { VitestSummaryData } from './VitestSummary';

afterEach(cleanup);

const makeOutcome = (overrides: Partial<AgentOutcome> = {}): AgentOutcome => ({
  id: 'outcome-1',
  agent_id: 'agent-1',
  source: 'test-source',
  signal: 'accepted',
  story_id: 'COM-1234',
  timestamp: '2026-12-30T10:00:00Z',
  evidence: 'Test evidence',
  evidence_url: null,
  evidence_links: [],
  details: {},
  ...overrides,
});

describe('AgentSelfImprovementOutcomes', () => {
  describe('empty state', () => {
    it('renders EmptyNote when outcomes array is empty', () => {
      render(<AgentSelfImprovementOutcomes outcomes={[]} />);

      expect(screen.getByText('Recent outcomes')).toBeTruthy();
      expect(screen.getByText('No recent outcomes for this agent yet.')).toBeTruthy();
      expect(screen.queryByRole('list')).toBeNull();
    });
  });

  describe('failure rendering and badge semantics', () => {
    it('renders accepted signal with success tone', () => {
      const outcome = makeOutcome({ signal: 'accepted' });
      render(<AgentSelfImprovementOutcomes outcomes={[outcome]} />);

      const badge = screen.getByText('accepted');
      expect(badge.tagName).toBe('SPAN');
      expect(badge.className).toContain('border-success');
      expect(badge.className).toContain('text-badge-success');
    });

    it('renders rejected signal with warning tone (failure)', () => {
      const outcome = makeOutcome({ signal: 'rejected' });
      render(<AgentSelfImprovementOutcomes outcomes={[outcome]} />);

      const badge = screen.getByText('rejected');
      expect(badge.tagName).toBe('SPAN');
      expect(badge.className).toContain('border-warning');
      expect(badge.className).toContain('text-badge-warning');
    });

    it('renders unknown signal with neutral tone', () => {
      const outcome = makeOutcome({ signal: 'unknown' });
      render(<AgentSelfImprovementOutcomes outcomes={[outcome]} />);

      const badge = screen.getByText('unknown');
      expect(badge.tagName).toBe('SPAN');
      expect(badge.className).toContain('border-border');
      expect(badge.className).toContain('text-badge-neutral');
    });

    it('badge semantics are not colour-only (signal text is visible)', () => {
      const outcome = makeOutcome({ signal: 'rejected' });
      render(<AgentSelfImprovementOutcomes outcomes={[outcome]} />);

      const badge = screen.getByText('rejected');
      expect(badge.textContent).toBe('rejected');
      expect(badge.tagName).toBe('SPAN');
    });
  });

  describe('wrapped follow-up story ids', () => {
    it('renders story_id as wrapped neutral Badge when present', () => {
      const outcome = makeOutcome({ story_id: 'COM-5678' });
      render(<AgentSelfImprovementOutcomes outcomes={[outcome]} />);

      const badge = screen.getByText('COM-5678');
      expect(badge.tagName).toBe('SPAN');
      expect(badge.className).toContain('border-border');
      expect(badge.className).toContain('wrap-anywhere');
    });

    it('omits story_id Badge when story_id is null', () => {
      const outcome = makeOutcome({ story_id: null });
      render(<AgentSelfImprovementOutcomes outcomes={[outcome]} />);

      expect(screen.queryByText('COM-')).toBeNull();
    });
  });

  describe('evidence and links', () => {
    it('renders evidence text when present', () => {
      const outcome = makeOutcome({ evidence: 'Detailed evidence text' });
      render(<AgentSelfImprovementOutcomes outcomes={[outcome]} />);

      expect(screen.getByText('Detailed evidence text')).toBeTruthy();
    });

    it('renders evidence links as accessible anchor tags', () => {
      const outcome = makeOutcome({
        evidence_url: 'https://example.com/evidence1',
        evidence_links: ['https://example.com/evidence2'],
      });
      render(<AgentSelfImprovementOutcomes outcomes={[outcome]} />);

      const links = screen.getAllByRole('link');
      expect(links).toHaveLength(2);
      expect(links[0].getAttribute('href')).toBe('https://example.com/evidence1');
      expect(links[1].getAttribute('href')).toBe('https://example.com/evidence2');
      expect(links[0].getAttribute('target')).toBe('_blank');
      expect(links[0].getAttribute('rel')).toContain('noopener');
    });

    it('deduplicates evidence links when evidence_url is in evidence_links', () => {
      const outcome = makeOutcome({
        evidence_url: 'https://example.com/same',
        evidence_links: ['https://example.com/same'],
      });
      render(<AgentSelfImprovementOutcomes outcomes={[outcome]} />);

      const links = screen.getAllByRole('link');
      expect(links).toHaveLength(1);
    });
  });

  describe('vitest summary integration', () => {
    it('renders VitestSummary when vitestSummary prop is provided', () => {
      const vitestSummary: VitestSummaryData = {
        passed: true,
        exitStatus: 0,
        suites: [{ file: 'test.ts', status: 'passed' }],
      };
      render(<AgentSelfImprovementOutcomes outcomes={[]} vitestSummary={vitestSummary} />);

      expect(screen.getByText('Consolidated vitest summary')).toBeTruthy();
      expect(screen.getByText('Overall: PASS')).toBeTruthy();
    });

    it('omits VitestSummary when vitestSummary is null', () => {
      render(<AgentSelfImprovementOutcomes outcomes={[]} vitestSummary={null} />);

      expect(screen.queryByText('Consolidated vitest summary')).toBeNull();
    });
  });

  describe('multiple outcomes', () => {
    it('renders list of outcomes with aria-label', () => {
      const outcomes = [
        makeOutcome({ id: '1', signal: 'accepted', story_id: 'COM-1' }),
        makeOutcome({ id: '2', signal: 'rejected', story_id: 'COM-2' }),
      ];
      render(<AgentSelfImprovementOutcomes outcomes={outcomes} />);

      const list = screen.getByRole('list', { name: 'Recent agent outcomes' });
      expect(list).toBeTruthy();
      const items = within(list).getAllByRole('listitem');
      expect(items).toHaveLength(2);
    });
  });
});
