import { isIsoDate } from './burndownWindow';
import { STORY_STATES } from './po';

/** An epic as returned by the backlog API. */
export interface Epic {
  identifier: string;
  title: string;
  description?: string | null;
  state?: string | null;
  priority?: number | null;
  parent?: string | null;
  parent_id?: string | null;
  derived?: boolean;
  is_derived?: boolean;
  derived_from?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
  started_at?: string | null;
  completed_at?: string | null;
  labels?: string[];
  [key: string]: unknown;
}

/** Known epic states, shared with stories. */
export const EPIC_STATES = STORY_STATES;

/** Supported date presets, before alias normalization. */
export type EpicDatePreset = 'all' | 'last7' | 'last30' | 'quarter' | 'custom';

/** Date preset or inclusive custom bounds, with date-only bounds spanning UTC days. */
export interface EpicDateRange {
  preset?: string | null;
  from?: string | null;
  to?: string | null;
}

/** A preset name, a range object, or no date filter. */
export type EpicDateRangeInput = string | EpicDateRange | null | undefined;

/** State and date filters; a supplied dateRange takes precedence over flattened fields. */
export interface EpicFilters {
  state?: string | null;
  dateRange?: EpicDateRangeInput;
  preset?: string | null;
  from?: string | null;
  to?: string | null;
}

const knownStates = new Set(EPIC_STATES.map((state) => state.toLowerCase()));
const dayMs = 86_400_000;
const lookbackDays = new Map([
  ['last7', 7],
  ['7d', 7],
  ['last-7-days', 7],
  ['last-7', 7],
  ['last30', 30],
  ['30d', 30],
  ['last-30-days', 30],
  ['last-30', 30],
]);

function trim(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function asList(epics: readonly Epic[] | null | undefined): readonly Epic[] {
  return Array.isArray(epics) ? epics : [];
}

function parseIso(value: unknown, endOfDay = false): number | undefined {
  const match =
    /^(\d{4}-\d{2}-\d{2})(T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?)?(Z|[+-]\d{2}:?\d{2})?$/i.exec(
      trim(value)
    );
  if (!match) return undefined;
  const [, day, time, zone] = match;
  if (!isIsoDate(day) || (!time && zone)) return undefined;

  const timestamp = Date.parse(time ? `${day}${time}${zone ?? 'Z'}` : day);
  if (!Number.isFinite(timestamp)) return undefined;
  return !time && endOfDay ? timestamp + dayMs - 1 : timestamp;
}

/** An epic is top-level when it has no parent reference or derived marker. */
export function isMainEpic(epic: Epic): boolean {
  return (
    epic != null &&
    typeof epic === 'object' &&
    !trim(epic.parent) &&
    !trim(epic.parent_id) &&
    epic.derived !== true &&
    epic.is_derived !== true &&
    !trim(epic.derived_from)
  );
}

/** Selects only top-level epics, in input order, even when none qualify. */
export function selectMainEpics(epics: readonly Epic[] | null | undefined): Epic[] {
  return asList(epics).filter(isMainEpic);
}

/** Filters by a known state, ignoring case and whitespace; unknown states mean All. */
export function filterByState(
  epics: readonly Epic[] | null | undefined,
  state: string | null | undefined
): Epic[] {
  const list = asList(epics);
  const key = trim(state).toLowerCase();
  return knownStates.has(key)
    ? list.filter((epic) => trim(epic?.state).toLowerCase() === key)
    : [...list];
}

/**
 * Filters by ISO-8601 `created_at`, interpreting dates and unzoned times in UTC.
 * Active ranges exclude missing or invalid timestamps; invalid `now` disables relative presets.
 */
export function filterByDateRange(
  epics: readonly Epic[] | null | undefined,
  range: EpicDateRangeInput,
  now: Date | string | number = new Date()
): Epic[] {
  const list = asList(epics);
  const { preset, from, to } = typeof range === 'string' ? { preset: range } : (range ?? {});
  const key = trim(preset).toLowerCase();
  let start: number | undefined;
  let end: number | undefined;

  if (key === 'custom' || from !== undefined || to !== undefined) {
    start = parseIso(from);
    end = parseIso(to, true);
  } else {
    const days = lookbackDays.get(key);
    if (days === undefined && key !== 'quarter' && key !== 'this-quarter') return [...list];

    end = typeof now === 'string' ? parseIso(now) : new Date(now).getTime();
    if (end === undefined || !Number.isFinite(end)) return [...list];

    if (days !== undefined) {
      start = end - days * dayMs;
    } else {
      const quarter = new Date(end);
      quarter.setUTCMonth(Math.floor(quarter.getUTCMonth() / 3) * 3, 1);
      start = quarter.setUTCHours(0, 0, 0, 0);
    }
  }

  if (start === undefined && end === undefined) return [...list];
  const lower = start ?? -Infinity;
  const upper = end ?? Infinity;
  if (lower > upper) return [];

  return list.filter((epic) => {
    const created = parseIso(epic?.created_at);
    return created !== undefined && created >= lower && created <= upper;
  });
}

/** Filters epics by a case-insensitive query across identifier, title and description. */
export function filterBySearch(
  epics: readonly Epic[] | null | undefined,
  query: string | null | undefined
): Epic[] {
  const list = asList(epics);
  const needle = trim(query).toLowerCase();
  if (!needle) return [...list];
  return list.filter((epic) =>
    [epic.identifier, epic.title, epic.description ?? ''].some((value) =>
      trim(value).toLowerCase().includes(needle)
    )
  );
}

/** Applies both the state and date filters without changing the input. */
export function applyFilters(
  epics: readonly Epic[] | null | undefined,
  filters?: EpicFilters | null,
  now?: Date | string | number
): Epic[] {
  const { state, preset, from, to, dateRange = { preset, from, to } } = filters ?? {};
  return filterByDateRange(filterByState(epics, state), dateRange, now);
}
