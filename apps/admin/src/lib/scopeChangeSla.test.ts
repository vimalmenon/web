import { describe, expect, it } from 'vitest';
import {
  formatSlaDuration,
  getScopeChangeSlaDueAt,
  getScopeChangeTimeInStateSeconds,
  isScopeChangeOverdue,
  normalizeScopeChangeStatus,
  summarizeScopeChangeSla,
} from './scopeChangeSla';

const now = Date.parse('2026-12-22T00:00:00Z');
const hoursAgo = (hours: number) => new Date(now - hours * 3_600_000).toISOString();

describe('scope change SLA', () => {
  it.each(['overdue', 'escalation_flag', 'escalated'])('honors the %s flag', (flag) => {
    const request = { status: 'Submitted', sla_due_at: hoursAgo(-1), [flag]: true };
    expect(isScopeChangeOverdue(request, now)).toBe(true);
    expect(isScopeChangeOverdue({ ...request, [flag]: 'true' }, now)).toBe(false);
  });

  it.each(['Approved', 'Rejected', 'Withdrawn', 'Draft', 'approved', 'rejected'])(
    'does not infer overdue for %s',
    (status) => {
      expect(isScopeChangeOverdue({ status, sla_due_at: hoursAgo(1) }, now)).toBe(false);
    }
  );

  it('prefers the explicit deadline and treats equality as on track', () => {
    const request = { status: 'Submitted', status_changed_at: hoursAgo(40), overdue: false };
    expect(isScopeChangeOverdue({ ...request, sla_due_at: hoursAgo(0) }, now)).toBe(false);
    expect(isScopeChangeOverdue({ ...request, sla_due_at: hoursAgo(1) }, now)).toBe(true);
  });

  it('computes legacy deadlines using the current state timestamp and SLA', () => {
    const pending = { status: 'pending', sla_due_at: 'invalid', submitted_at: hoursAgo(25) };
    expect(isScopeChangeOverdue(pending, now)).toBe(true);
    expect(isScopeChangeOverdue({ ...pending, sla_hours: 26 }, now)).toBe(false);
    const review = { status: 'Under Review', submitted_at: hoursAgo(70) };
    expect(isScopeChangeOverdue({ ...review, review_started_at: hoursAgo(47) }, now)).toBe(false);
    expect(isScopeChangeOverdue({ ...review, review_started_at: hoursAgo(49) }, now)).toBe(true);
    expect(isScopeChangeOverdue({ ...review, status_changed_at: hoursAgo(12) }, now)).toBe(false);
    expect(isScopeChangeOverdue({ status: 'Submitted', updated_at: hoursAgo(25) }, now)).toBe(true);
    expect(isScopeChangeOverdue({ status: 'Submitted', created_at: hoursAgo(25) }, now)).toBe(true);
    expect(getScopeChangeSlaDueAt({ ...pending, sla_hours: Infinity })).toBeUndefined();
    expect(isScopeChangeOverdue({ status: 'Submitted' }, now)).toBe(false);
  });

  it.each([
    ['pending', 'Submitted'],
    ['approved', 'Approved'],
    ['rejected', 'Rejected'],
  ])('normalizes %s to %s', (status, normalized) => {
    expect(normalizeScopeChangeStatus(status)).toBe(normalized);
  });

  it('uses finite backend time or derives it from the first valid timestamp', () => {
    const request = { status: 'Under Review', status_changed_at: hoursAgo(2) };
    expect(getScopeChangeTimeInStateSeconds({ ...request, time_in_state_seconds: 0 }, now)).toBe(0);
    expect(getScopeChangeTimeInStateSeconds({ ...request, time_in_state_seconds: NaN }, now)).toBe(
      7200
    );
    expect(
      getScopeChangeTimeInStateSeconds(
        { ...request, status_changed_at: 'invalid', review_started_at: hoursAgo(1) },
        now
      )
    ).toBe(3600);
    expect(
      getScopeChangeTimeInStateSeconds({ ...request, status_changed_at: hoursAgo(-1) }, now)
    ).toBe(0);
    expect(getScopeChangeTimeInStateSeconds({ status: 'Draft' }, now)).toBe(0);
  });

  it.each([
    [-1, '<1m'],
    [0, '<1m'],
    [59, '<1m'],
    [2700, '45m'],
    [8100, '2h 15m'],
    [273600, '3d 4h'],
  ])('formats %d seconds as %s', (seconds, expected) => {
    expect(formatSlaDuration(seconds)).toBe(expected);
  });

  it('counts and sorts requests without changing the input', () => {
    const requests = Object.freeze([
      { id: 'd', status: 'Submitted', seconds_overdue: 7200, overdue: true },
      { id: 'b', status: 'pending', created_at: hoursAgo(26) },
      { id: 'a', status: 'Submitted', sla_due_at: hoursAgo(-1) },
      { id: 'c', status: 'Under Review', sla_due_at: hoursAgo(3), seconds_overdue: 0 },
      { id: 'e', status: 'Approved' },
    ]);
    const summary = summarizeScopeChangeSla(requests, now);
    expect(summary).toMatchObject({ total: 5, active: 4, overdue: 3 });
    expect(summary.overdueRequests.map(({ id }) => id)).toEqual(['c', 'b', 'd']);
    expect(summary.activeRequests.map(({ id }) => id)).toEqual(['b', 'c', 'd', 'a']);
    expect(requests.map(({ id }) => id)).toEqual(['d', 'b', 'a', 'c', 'e']);
  });
});
