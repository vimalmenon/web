import { describe, expect, it } from 'vitest';
import { computeDurations, formatDuration } from './formatDuration';

describe('formatDuration', () => {
  it.each([null, undefined, NaN, 0, -1])('returns <1h for %s', (ms) => {
    expect(formatDuration(ms)).toBe('<1h');
  });

  it('returns <1h for durations under an hour', () => {
    expect(formatDuration(30 * 60 * 1000)).toBe('<1h');
  });

  it('formats hours and days', () => {
    expect(formatDuration(3600 * 1000)).toBe('1h');
    expect(formatDuration(12 * 3600 * 1000)).toBe('12h');
    expect(formatDuration(24 * 3600 * 1000)).toBe('1d');
    expect(formatDuration(3 * 24 * 3600 * 1000 + 4 * 3600 * 1000)).toBe('3d 4h');
    expect(formatDuration(3 * 24 * 3600 * 1000)).toBe('3d');
  });
});

describe('computeDurations', () => {
  const created = '2026-01-01T00:00:00.000Z';
  const started = '2026-01-01T02:00:00.000Z';
  const completed = '2026-01-01T14:00:00.000Z';
  const now = Date.parse('2026-01-01T20:00:00.000Z');

  it('computes total and worked durations for completed stories', () => {
    expect(computeDurations(created, started, completed, now)).toEqual({
      total: '14h',
      worked: '12h',
      inProgress: null,
    });
  });

  it('computes total without worked duration when not started', () => {
    expect(computeDurations(created, null, completed, now)).toEqual({
      total: '14h',
      worked: null,
      inProgress: null,
    });
  });

  it('computes in-progress duration for started stories', () => {
    expect(computeDurations(created, started, null, now)).toEqual({
      total: null,
      worked: null,
      inProgress: '20h',
    });
  });

  it('returns null durations for stories not started', () => {
    expect(computeDurations(created, null, null, now)).toEqual({
      total: null,
      worked: null,
      inProgress: null,
    });
  });

  it('does not compute total or in-progress duration for invalid created dates', () => {
    expect(computeDurations('invalid', started, null, now)).toEqual({
      total: null,
      worked: null,
      inProgress: null,
    });
  });
});
