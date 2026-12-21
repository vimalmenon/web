import { describe, expect, it } from 'vitest';
import { DEFAULT_AGING_THRESHOLD_DAYS, daysInState, isAging } from './storyAge';

const now = new Date('2026-02-20T12:00:00.000Z');
const isoDaysAgo = (days: number) => new Date(now.getTime() - days * 86_400_000).toISOString();

describe('daysInState', () => {
  it.each([
    {
      item: { state: 'Backlog', created_at: isoDaysAgo(21), started_at: isoDaysAgo(1) },
      expected: 21,
    },
    {
      item: { state: 'Grooming', grooming_started_at: isoDaysAgo(5), created_at: isoDaysAgo(30) },
      expected: 5,
    },
    { item: { state: 'Grooming', created_at: isoDaysAgo(30) }, expected: 30 },
    {
      item: { state: 'Grooming', grooming_started_at: 'invalid', created_at: isoDaysAgo(30) },
      expected: 30,
    },
    {
      item: { state: 'In Progress', started_at: isoDaysAgo(7), picked_at: isoDaysAgo(20) },
      expected: 7,
    },
    { item: { state: 'In Progress', picked_at: isoDaysAgo(20) }, expected: 20 },
    {
      item: { state: 'In Progress', started_at: 'invalid', picked_at: isoDaysAgo(20) },
      expected: 20,
    },
    { item: { state: 'In Review', started_at: isoDaysAgo(4) }, expected: 4 },
    { item: { state: 'Done', completed_at: isoDaysAgo(2) }, expected: 2 },
  ])('returns $expected days for $item', ({ item, expected }) => {
    expect(daysInState(item, now)).toBe(expected);
  });

  it.each([null, undefined, 'Todo', 'Ready', 'Blocked', 'Canceled', 'constructor'])(
    'returns null for unmapped state %s',
    (state) => {
      expect(daysInState({ state, created_at: isoDaysAgo(21) }, now)).toBeNull();
    }
  );

  it.each([undefined, null, '', 'invalid'])(
    'returns null without usable timestamps (%s)',
    (date) => {
      expect(
        daysInState({ state: 'In Progress', started_at: date, picked_at: date }, now)
      ).toBeNull();
    }
  );

  it('does not fall back when the first parseable timestamp is in the future', () => {
    expect(
      daysInState(
        { state: 'In Progress', started_at: isoDaysAgo(-1), picked_at: isoDaysAgo(7) },
        now
      )
    ).toBeNull();
  });

  it('returns null for an invalid clock', () => {
    expect(daysInState({ state: 'Backlog', created_at: isoDaysAgo(3) }, new Date(NaN))).toBeNull();
  });

  it('counts only full days', () => {
    expect(daysInState({ state: 'Backlog', created_at: isoDaysAgo(3 + 23 / 24) }, now)).toBe(3);
  });
});

describe('isAging', () => {
  it('starts flagging at the default 14-day threshold', () => {
    expect(DEFAULT_AGING_THRESHOLD_DAYS).toBe(14);
    expect(isAging(13)).toBe(false);
    expect(isAging(14)).toBe(true);
    expect(isAging(15)).toBe(true);
  });

  it('honors a custom threshold', () => {
    expect(isAging(6, 7)).toBe(false);
    expect(isAging(7, 7)).toBe(true);
    expect(isAging(8, 7)).toBe(true);
  });

  it.each([null, undefined, NaN, Infinity])('does not flag unavailable age %s', (days) => {
    expect(isAging(days)).toBe(false);
  });
});
