import { describe, expect, it } from 'vitest';
import { pctOf, toFeatureProgress } from './featureProgress';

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
