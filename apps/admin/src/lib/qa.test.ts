import { describe, expect, it } from 'vitest';

import type { BacklogItem, StorySpecs } from './helios';
import { deriveQa, isAbsoluteHttpUrl, validateVerdict } from './qa';

const evidenceUrl = 'https://example.com/qa/audit-export';
const submittedAt = '2026-12-17T01:00:00Z';
const reviewedAt = '2026-12-17T03:00:00Z';

function makeItem(identifier: string, overrides: Partial<BacklogItem> = {}): BacklogItem {
  return {
    identifier,
    title: 'Verify audit export',
    state: 'In Review',
    priority: 2,
    assignee: 'audit-owner',
    parent: 'COM-100',
    url: null,
    description: null,
    labels: [],
    ...overrides,
  };
}

function makeSpecs(identifier: string, overrides: Partial<StorySpecs> = {}): StorySpecs {
  return {
    identifier,
    acceptance_criteria: 'Given/When/Then',
    test_notes: '',
    copilot_prompt: '',
    blocked_by: [],
    test_evidence: [],
    started_at: null,
    completed_at: null,
    ...overrides,
  };
}

describe('isAbsoluteHttpUrl', () => {
  it.each(['https://example.com', 'http://example.com/a?b=1'])('accepts %j', (value) => {
    expect(isAbsoluteHttpUrl(value)).toBe(true);
  });

  it.each([
    '',
    'relative/path',
    'javascript:alert(1)',
    'not a url',
    'https://',
    'https://exa mple.com',
  ])('rejects %j', (value) => {
    expect(isAbsoluteHttpUrl(value)).toBe(false);
  });
});

describe('validateVerdict', () => {
  it('accepts a pass with an evidence link and no findings', () => {
    expect(validateVerdict('pass', [evidenceUrl], '')).toBeNull();
  });

  it('rejects a pass without evidence', () => {
    expect(validateVerdict('pass', [], '')).toBe('Add a QA evidence link before signing off.');
  });

  it('rejects a pass with a non-HTTP evidence link', () => {
    expect(validateVerdict('pass', ['ftp://example.com/report'], '')).toBe(
      'QA evidence links must be absolute http(s) URLs.'
    );
  });

  it('rejects a fail without findings', () => {
    expect(validateVerdict('fail', [], '')).toBe('Add findings before sending this story back.');
  });

  it('accepts a fail with findings and no evidence', () => {
    expect(validateVerdict('fail', [], 'The export omits the actor.')).toBeNull();
  });
});

describe('deriveQa', () => {
  it('filters the inbox, orders it oldest-first, and derives review details', () => {
    const { inbox, metrics } = deriveQa(
      [
        makeItem('COM-102', { picked_by_agent: 'homelab' }),
        makeItem('COM-103', { state: 'In Progress' }),
        makeItem('COM-101'),
      ],
      [
        makeSpecs('COM-102', {
          submitted_for_review_at: '2026-12-17T02:00:00Z',
          acceptance_criteria: ' \t ',
          qa_evidence: [],
          test_evidence: [evidenceUrl],
        }),
        makeSpecs('COM-101', {
          submitted_for_review_at: submittedAt,
          test_evidence: [evidenceUrl],
        }),
      ]
    );

    expect(
      inbox.map(({ identifier, implementer, hasAcceptanceCriteria, evidenceCount }) => ({
        identifier,
        implementer,
        hasAcceptanceCriteria,
        evidenceCount,
      }))
    ).toEqual([
      {
        identifier: 'COM-101',
        implementer: 'audit-owner',
        hasAcceptanceCriteria: true,
        evidenceCount: 1,
      },
      {
        identifier: 'COM-102',
        implementer: 'homelab',
        hasAcceptanceCriteria: false,
        evidenceCount: 0,
      },
    ]);
    expect(metrics).toEqual({ awaitingReview: 2, passed: 0, failed: 0, avgHoursInReview: null });
  });

  it('uses acceptance criteria from the description when structured criteria are empty', () => {
    const { inbox } = deriveQa(
      [makeItem('COM-101', { description: '## Acceptance Criteria\n\nThe result is visible.' })],
      [makeSpecs('COM-101', { acceptance_criteria: '' })]
    );

    expect(inbox[0].hasAcceptanceCriteria).toBe(true);
  });

  it('prefers the finishing agent over the picker and assignee', () => {
    const { inbox } = deriveQa(
      [makeItem('COM-101', { picked_by_agent: 'homelab', finished_by_agent: 'macbook' })],
      []
    );

    expect(inbox[0].implementer).toBe('macbook');
  });

  it('excludes negative review durations from the average without dropping verdicts', () => {
    const { metrics } = deriveQa(
      [],
      [
        makeSpecs('COM-101', {
          qa_verdict: 'pass',
          submitted_for_review_at: '2026-12-17T05:00:00Z',
          qa_reviewed_at: reviewedAt,
        }),
        makeSpecs('COM-102', {
          qa_verdict: 'pass',
          submitted_for_review_at: submittedAt,
          qa_reviewed_at: reviewedAt,
        }),
      ]
    );

    expect(metrics.passed).toBe(2);
    expect(metrics.avgHoursInReview).toBe(2);
  });

  it('counts verdicts, averages timed reviews, and orders the verdict ledger newest-first', () => {
    const { metrics, ledger } = deriveQa(
      [makeItem('COM-103')],
      [
        makeSpecs('COM-102', {
          qa_verdict: 'fail',
          qa_reviewed_at: '2026-12-17T02:00:00Z',
          qa_findings: 'The export omits the actor.',
        }),
        makeSpecs('COM-103', { qa_verdict: null, submitted_for_review_at: submittedAt }),
        makeSpecs('COM-101', {
          qa_verdict: 'pass',
          qa_reviewer: 'quality-analyst',
          qa_reviewed_at: reviewedAt,
          submitted_for_review_at: submittedAt,
        }),
      ]
    );

    expect(metrics).toEqual({
      awaitingReview: 1,
      passed: 1,
      failed: 1,
      avgHoursInReview: expect.closeTo(2),
    });
    expect(ledger).toEqual([
      {
        identifier: 'COM-101',
        verdict: 'pass',
        reviewer: 'quality-analyst',
        reviewedAt,
        findings: '',
      },
      {
        identifier: 'COM-102',
        verdict: 'fail',
        reviewer: null,
        reviewedAt: '2026-12-17T02:00:00Z',
        findings: 'The export omits the actor.',
      },
    ]);
  });
});
