import { describe, expect, it } from 'vitest';
import {
  addIsoDays,
  buildBurndownXTicks,
  buildBurndownYTicks,
  burndownBounds,
  formatBurndownDate,
  isIsoDate,
  localIsoDate,
  sevenDayWindow,
  validateBurndownStart,
} from './burndownWindow';

const today = '2026-12-20';
const dates = (length: number, start = '2026-12-01') =>
  Array.from({ length }, (_, i) => addIsoDays(start, i));

describe('burn-down windows', () => {
  it('uses the local calendar date and adds days across a year boundary', () => {
    expect(localIsoDate(new Date(2026, 0, 2, 23, 30))).toBe('2026-01-02');
    expect(addIsoDays('2026-12-31', 1)).toBe('2027-01-01');
  });

  it('checks for real ISO dates, including leap days', () => {
    expect(isIsoDate('2024-02-29')).toBe(true);
    expect(isIsoDate('2026-02-29')).toBe(false);
    expect(isIsoDate('2026-12-1')).toBe(false);
    expect(isIsoDate('2026-12-01T00:00:00Z')).toBe(false);
  });

  it('allows a start exactly 90 days ago and includes today as the seventh date', () => {
    expect(burndownBounds(today)).toEqual({ minStart: '2026-09-21', maxEnd: today });
    const { start, end } = sevenDayWindow(today);
    expect(dates(7, start)).toEqual([
      '2026-12-14',
      '2026-12-15',
      '2026-12-16',
      '2026-12-17',
      '2026-12-18',
      '2026-12-19',
      '2026-12-20',
    ]);
    expect(end).toBe(today);
  });

  it.each([
    ['  ', 'Choose a start date.'],
    ['2026-11-31', 'Enter a valid date (YYYY-MM-DD).'],
    ['2026-09-20', 'Start date must be within the last 90 days (on or after 2026-09-21).'],
    ['2026-12-21', 'Start date cannot be in the future.'],
  ])('rejects start %j with the relevant error', (value, error) => {
    expect(validateBurndownStart(value, today)).toEqual({ valid: false, error });
  });

  it.each(['2026-09-21', '2026-12-14', today])('accepts and trims start %s', (start) => {
    expect(validateBurndownStart(` ${start} `, today)).toEqual({ valid: true, error: null, start });
  });
});

describe('burn-down ticks', () => {
  it('formats valid dates and leaves invalid labels unchanged', () => {
    expect(formatBurndownDate('2026-12-01')).toBe('Dec 1');
    expect(formatBurndownDate('2026-12-32')).toBe('2026-12-32');
  });

  it('anchors a single date at the start and omits ticks without dates', () => {
    expect(buildBurndownXTicks([])).toEqual([]);
    expect(buildBurndownXTicks(dates(1))).toEqual([
      { label: 'Dec 1', positionPct: 0, anchor: 'start' },
    ]);
  });

  it.each([
    [2, [0, 1]],
    [3, [0, 1, 2]],
    [4, [0, 1, 2, 3]],
    [7, [0, 2, 3, 5, 6]],
    [31, [0, 8, 15, 23, 30]],
  ])('spaces and anchors X ticks over %i dates', (length, indices) => {
    expect(buildBurndownXTicks(dates(length))).toEqual(
      indices.map((index) => ({
        label: `Dec ${index + 1}`,
        positionPct: (index / (length - 1)) * 100,
        anchor: index === 0 ? 'start' : index === length - 1 ? 'end' : 'middle',
      }))
    );
  });

  it('clamps the requested X tick count to 4 through 6', () => {
    expect(buildBurndownXTicks(dates(31), 2)).toHaveLength(4);
    expect(buildBurndownXTicks(dates(31), 20)).toHaveLength(6);
  });

  it('rounds five evenly spaced Y ticks from the maximum to zero', () => {
    expect(buildBurndownYTicks(13)).toEqual([
      { value: 13, label: '13', positionPct: 0 },
      { value: 10, label: '10', positionPct: 25 },
      { value: 7, label: '7', positionPct: 50 },
      { value: 3, label: '3', positionPct: 75 },
      { value: 0, label: '0', positionPct: 100 },
    ]);
    expect(buildBurndownYTicks(0)[0].value).toBe(1);
  });
});
