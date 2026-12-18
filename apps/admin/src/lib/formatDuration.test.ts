import { describe, expect, it } from 'vitest';
import { computeDurations, formatDuration } from './formatDuration';

describe('formatDuration', () => {
  it.each([
    [null, '—'],
    [undefined, '—'],
    [NaN, '—'],
    [0, '—'],
    [-1, '—'],
    [59_000, '<1m'],
    [60_000, '1m'],
    [3_540_000, '59m'],
    [3_600_000, '1h'],
    [5_400_000, '1h 30m'],
    [86_340_000, '23h 59m'],
    [86_400_000, '1d'],
    [90_000_000, '1d 1h'],
    [273_600_000, '3d 4h'],
    [259_200_000, '3d'],
    [275_400_000, '3d 4h'],
  ])('formats %s as %s', (input, expected) => {
    expect(formatDuration(input)).toBe(expected);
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
      inProgress: '18h',
    });
  });

  it('returns null durations for stories not started', () => {
    expect(computeDurations(created, null, null, now)).toEqual({
      total: null,
      worked: null,
      inProgress: null,
    });
  });

  it.each(['invalid', null])('computes in-progress duration with created date %s', (createdAt) => {
    expect(computeDurations(createdAt, started, null, now)).toEqual({
      total: null,
      worked: null,
      inProgress: '18h',
    });
  });

  it('does not compute in-progress duration for invalid started dates', () => {
    expect(computeDurations(created, 'invalid', null, now)).toEqual({
      total: null,
      worked: null,
      inProgress: null,
    });
  });

  it.each([undefined, '', '   ', 'not-a-date'])(
    'returns a null in-progress duration for missing or unparseable started_at %j',
    (startedAt) => {
      expect(computeDurations(created, startedAt, null, now)).toEqual({
        total: null,
        worked: null,
        inProgress: null,
      });
    }
  );

  it('trims surrounding whitespace when parsing started_at', () => {
    expect(computeDurations(created, ' 2026-01-01T02:00:00.000Z ', null, now)).toEqual({
      total: null,
      worked: null,
      inProgress: '18h',
    });
  });

  it('treats non-string timestamps at runtime as invalid instead of coercing them', () => {
    expect(computeDurations(created, 0 as unknown as string, null, now)).toEqual({
      total: null,
      worked: null,
      inProgress: null,
    });
    expect(computeDurations(created, 12345 as unknown as string, completed, now)).toEqual({
      total: '14h',
      worked: null,
      inProgress: null,
    });
  });

  it('keeps total intact while worked and inProgress are null when started_at is invalid on a completed story', () => {
    expect(computeDurations(created, 'invalid', completed, now)).toEqual({
      total: '14h',
      worked: null,
      inProgress: null,
    });
  });
});
