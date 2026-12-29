import { describe, expect, it } from 'vitest';
import {
  applyFilters,
  filterByDateRange,
  filterBySearch,
  filterByState,
  isMainEpic,
  selectMainEpics,
  type Epic,
} from './epics';

const now = '2026-12-20T12:00:00.000Z';
const makeEpic = (identifier: string, fields: Partial<Epic> = {}): Epic => ({
  identifier,
  title: identifier,
  ...fields,
});
const at = (created_at: string) => makeEpic(created_at, { created_at });
const missingDate = makeEpic('missing');
const invalidDate = at('not a date');
const nowEpic = at(now);
const futureEpic = at('2026-12-20T12:00:00.001Z');
const nonArray = {} as readonly Epic[];

describe('selecting main epics', () => {
  it.each([null, undefined, '', ' \t '])('accepts a top-level epic with parent %j', (parent) => {
    expect(isMainEpic(makeEpic('COM-6682', { parent }))).toBe(true);
  });

  it('accepts missing fields, blank references, and false markers', () => {
    expect(isMainEpic({} as Epic)).toBe(true);
    expect(
      isMainEpic(
        makeEpic('COM-6682', {
          parent_id: ' ',
          derived: false,
          is_derived: false,
          derived_from: ' ',
        })
      )
    ).toBe(true);
  });

  it.each([
    { parent: ' COM-1 ' },
    { parent_id: 'COM-1' },
    { derived: true },
    { is_derived: true },
    { derived_from: 'COM-1' },
  ])('rejects an epic with marker %j', (fields) => {
    expect(isMainEpic(makeEpic('COM-2', fields))).toBe(false);
  });

  it('keeps COM-6682 and other top-level epics in order, not its derived epic', () => {
    const main = makeEpic('COM-6682', { parent: null });
    const derived = makeEpic('COM-6758', { parent: 'COM-6682' });
    const another = makeEpic('COM-1');
    const mixed = Object.freeze([main, derived, another]);

    expect(selectMainEpics(mixed)).toEqual([main, another]);
    expect(mixed).toEqual([main, derived, another]);
  });

  it('returns an empty list for a derived-only COM-6682 payload', () => {
    expect(
      selectMainEpics([
        makeEpic('COM-6758', { parent: 'COM-6682' }),
        makeEpic('COM-6759', { derived_from: 'COM-6682' }),
      ])
    ).toEqual([]);
  });

  it.each([null, undefined, nonArray])('returns an empty list for non-array input %j', (input) => {
    expect(selectMainEpics(input)).toEqual([]);
  });

  it('skips malformed rows while still accepting objects with missing fields', () => {
    const empty = {} as Epic;
    expect(selectMainEpics([null as unknown as Epic, 1 as unknown as Epic, empty])).toEqual([
      empty,
    ]);
  });
});

describe('filterByState', () => {
  const done = makeEpic('done', { state: ' DONE ' });
  const inProgress = makeEpic('in-progress', { state: 'In Progress' });
  const noState = makeEpic('null-state', { state: null });
  const epics = Object.freeze([done, noState, inProgress, missingDate]);

  it('matches known states with case and whitespace normalization without mutating the list', () => {
    expect(filterByState(epics, ' done ')).toEqual([done]);
    expect(filterByState(epics, 'In Progress')).toEqual([inProgress]);
    expect(epics).toEqual([done, noState, inProgress, missingDate]);
  });

  it.each(['all', ' ALL ', 'Bogus', ' ', null, undefined])('treats state %j as All', (state) => {
    expect(filterByState(epics, state)).toEqual(epics);
  });

  it('treats non-array input as empty', () => {
    expect(filterByState(nonArray, 'Done')).toEqual([]);
  });
});

describe('filterByDateRange', () => {
  const allDates = Object.freeze([missingDate, invalidDate, nowEpic]);

  it.each(['all', '', 'Bogus', 'custom', null, undefined, {}])(
    'includes even missing and invalid dates when range %j is inactive',
    (range) => {
      expect(filterByDateRange(allDates, range, now)).toEqual(allDates);
    }
  );

  it.each(['last7', '7d', 'last-7-days', 'last-7'])(
    'applies inclusive seven-day boundaries for %s',
    (preset) => {
      const boundary = at('2026-12-13T12:00:00.000Z');
      const tooOld = at('2026-12-13T11:59:59.999Z');
      const recent = at('2026-12-19T00:00:00.000Z');
      const epics = Object.freeze([...allDates, futureEpic, tooOld, boundary, recent]);

      expect(filterByDateRange(epics, preset, now)).toEqual([nowEpic, boundary, recent]);
      expect(epics).toEqual([...allDates, futureEpic, tooOld, boundary, recent]);
    }
  );

  it.each(['last30', '30d', 'last-30-days', 'last-30'])(
    'applies the thirty-day window for %s',
    (preset) => {
      const recent = at('2026-11-21T12:00:00.000Z');
      const old = at('2026-11-19T12:00:00.000Z');
      expect(filterByDateRange([old, recent, futureEpic], { preset }, Date.parse(now))).toEqual([
        recent,
      ]);
    }
  );

  it.each(['quarter', 'this-quarter'])('starts %s at the UTC calendar boundary', (preset) => {
    const priorQuarter = at('2026-09-30T23:59:59.999Z');
    const quarterStart = at('2026-10-01T00:00:00.000Z');
    const clock = new Date(now);
    expect(
      filterByDateRange([priorQuarter, quarterStart, ...allDates, futureEpic], preset, clock)
    ).toEqual([quarterStart, nowEpic]);
    expect(clock.toISOString()).toBe(now);
  });

  it('covers both UTC days inclusively when custom bounds are date-only', () => {
    const before = at('2026-11-30T23:59:59.999Z');
    const first = at('2026-12-01T00:00:00.000Z');
    const last = at('2026-12-10T23:59:59.999Z');
    const after = at('2026-12-11T00:00:00.000Z');
    expect(
      filterByDateRange([before, first, last, after, ...allDates], {
        from: '2026-12-01',
        to: '2026-12-10',
      })
    ).toEqual([first, last]);
  });

  it('honors exact timestamp bounds and ISO offsets, treating unzoned times as UTC', () => {
    const first = at('2026-12-10T00:00:00Z');
    const last = at('2026-12-10T01:00:00');
    const after = at('2026-12-10T01:00:00.001Z');
    expect(
      filterByDateRange([first, last, after], {
        preset: 'custom',
        from: '2026-12-10T08:00:00+08:00',
        to: '2026-12-10T01:00:00Z',
      })
    ).toEqual([first, last]);
  });

  it('uses open bounds for absent or invalid endpoints', () => {
    const before = at('2026-12-01');
    const epics = [before, ...allDates];
    expect(filterByDateRange(epics, { from: '2026-12-20' })).toEqual([nowEpic]);
    expect(filterByDateRange(epics, { to: '2026-12-19' })).toEqual([before]);
    expect(
      filterByDateRange(epics, { preset: 'last7', from: 'bad', to: '2026-12-19' }, now)
    ).toEqual([before]);
    expect(filterByDateRange(epics, { from: '2026-12-20', to: 'bad' })).toEqual([nowEpic]);
  });

  it('ignores two invalid bounds but rejects valid reversed bounds', () => {
    expect(filterByDateRange(allDates, { from: '2026-02-30', to: ' ' })).toEqual(allDates);
    expect(filterByDateRange(allDates, { from: '2026-12-20', to: '2026-12-19' })).toEqual([]);
  });

  it('excludes malformed timestamps even when the platform might coerce them', () => {
    const epics = [
      at(' '),
      at('2026-11-31T00:00:00Z'),
      at('2026-12-01Z'),
      at('2026-12-01T25:00:00Z'),
      nowEpic,
    ];
    expect(filterByDateRange(epics, { from: '2026-11-01' })).toEqual([nowEpic]);
  });

  it.each(['bad', new Date(NaN), NaN])('disables relative filters for invalid now %j', (clock) => {
    expect(filterByDateRange(allDates, 'last7', clock)).toEqual(allDates);
  });

  it('treats non-array input as empty', () => {
    expect(filterByDateRange(nonArray, 'last7', now)).toEqual([]);
  });
});

describe('applyFilters', () => {
  const recent = makeEpic('recent-done', { state: 'Done', created_at: now });
  const old = makeEpic('old-done', { state: 'Done', created_at: '2026-11-01' });
  const inProgress = makeEpic('in-progress', { state: 'In Progress', created_at: now });
  const undated = makeEpic('undated-done', { state: 'Done' });
  const epics = Object.freeze([recent, old, inProgress, undated]);

  it('intersects state and date filters, treating unknown states as All', () => {
    expect(applyFilters(epics, { state: 'Done', dateRange: 'last7' }, now)).toEqual([recent]);
    expect(applyFilters(epics, { state: 'Bogus', dateRange: 'last7' }, now)).toEqual([
      recent,
      inProgress,
    ]);
  });

  it('accepts state-only, date-only, and absent filters', () => {
    expect(applyFilters(epics, { state: 'Done' })).toEqual([recent, old, undated]);
    expect(applyFilters(epics, { dateRange: '7d' }, now)).toEqual([recent, inProgress]);
    expect(applyFilters(epics)).toEqual(epics);
    expect(applyFilters(epics, null)).toEqual(epics);
  });

  it('uses flattened presets and bounds unless an explicit date range takes precedence', () => {
    expect(applyFilters(epics, { preset: 'last7' }, now)).toEqual([recent, inProgress]);
    expect(applyFilters(epics, { preset: 'custom', from: '2026-12-01', to: '2026-12-31' })).toEqual(
      [recent, inProgress]
    );
    expect(applyFilters(epics, { to: '2026-11-30' })).toEqual([old]);
    expect(applyFilters(epics, { dateRange: null, preset: 'last7' }, now)).toEqual(epics);
  });

  it('treats non-array input as empty', () => {
    expect(applyFilters(nonArray, { state: 'Done', dateRange: 'last7' }, now)).toEqual([]);
  });
});

describe('filterBySearch', () => {
  const epics = Object.freeze([
    makeEpic('COM-10', { title: 'Analytics dashboard', description: 'Build charts' }),
    makeEpic('COM-20', { title: 'Billing flow', description: 'Improve analytics exports' }),
    makeEpic('COM-30', { title: 'Search improvements' }),
  ]);

  it('matches identifier, title and description case-insensitively', () => {
    expect(filterBySearch(epics, 'com-10')).toEqual([epics[0]]);
    expect(filterBySearch(epics, 'BILLING')).toEqual([epics[1]]);
    expect(filterBySearch(epics, 'analytics')).toEqual([epics[0], epics[1]]);
    expect(filterBySearch(epics, 'charts')).toEqual([epics[0]]);
  });

  it('returns all epics for blank queries and handles non-array input', () => {
    expect(filterBySearch(epics, '')).toEqual(epics);
    expect(filterBySearch(epics, '   ')).toEqual(epics);
    expect(filterBySearch(epics, null)).toEqual(epics);
    expect(filterBySearch(nonArray, 'com')).toEqual([]);
  });
});
