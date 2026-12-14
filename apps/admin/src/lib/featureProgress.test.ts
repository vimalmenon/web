import { describe, expect, it } from 'vitest';
import { isRollupStale, pctOf, toFeatureProgress } from './featureProgress';

describe('pctOf', () => {
  it('returns zero for an empty total', () => {
    expect(pctOf(0, 0)).toBe(0);
  });

  it('rounds the percentage', () => {
    expect(pctOf(2, 4)).toBe(50);
    expect(pctOf(1, 3)).toBe(33);
  });
});

describe('toFeatureProgress', () => {
  it('preserves order and adds percentages', () => {
    expect(
      toFeatureProgress([
        { feature: 'Product Owner', done: 2, total: 4 },
        { feature: 'Oracle', done: 1, total: 3 },
        { feature: 'Wiki', done: 0, total: 0 },
      ])
    ).toEqual([
      { feature: 'Product Owner', done: 2, total: 4, pct: 50 },
      { feature: 'Oracle', done: 1, total: 3, pct: 33 },
      { feature: 'Wiki', done: 0, total: 0, pct: 0 },
    ]);
  });
});

describe('isRollupStale', () => {
  const now = Date.parse('2026-12-14T10:00:00.000Z');

  it('returns false for a falsy computed timestamp', () => {
    expect(isRollupStale(undefined, 15, now)).toBe(false);
    expect(isRollupStale('', 15, now)).toBe(false);
  });

  it('returns false for an invalid computed timestamp', () => {
    expect(isRollupStale('not-a-date', 15, now)).toBe(false);
  });

  it('returns false for a falsy or non-positive threshold', () => {
    const computedAt = new Date(now - 16 * 60_000).toISOString();
    expect(isRollupStale(computedAt, undefined, now)).toBe(false);
    expect(isRollupStale(computedAt, 0, now)).toBe(false);
    expect(isRollupStale(computedAt, -1, now)).toBe(false);
  });

  it('returns false for a fresh rollup', () => {
    const computedAt = new Date(now - 1 * 60_000).toISOString();
    expect(isRollupStale(computedAt, 15, now)).toBe(false);
  });

  it('returns true for an old rollup', () => {
    const computedAt = new Date(now - 16 * 60_000).toISOString();
    expect(isRollupStale(computedAt, 15, now)).toBe(true);
  });
});
