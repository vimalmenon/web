export const BURNDOWN_MAX_HISTORY_DAYS = 90;
export const BURNDOWN_WEEK_DAYS = 7;

export function localIsoDate(date = new Date()): string {
  return [
    String(date.getFullYear()).padStart(4, '0'),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-');
}

export function isIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function addIsoDays(iso: string, days: number): string {
  const date = new Date(iso);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function burndownBounds(todayIso: string): { minStart: string; maxEnd: string } {
  return { minStart: addIsoDays(todayIso, -BURNDOWN_MAX_HISTORY_DAYS), maxEnd: todayIso };
}

export function sevenDayWindow(todayIso: string): { start: string; end: string } {
  return { start: addIsoDays(todayIso, 1 - BURNDOWN_WEEK_DAYS), end: todayIso };
}

export function validateBurndownStart(
  value: string,
  todayIso: string
): { valid: boolean; error: string | null; start?: string } {
  const start = value.trim();
  if (!start) return { valid: false, error: 'Choose a start date.' };
  if (!isIsoDate(start)) return { valid: false, error: 'Enter a valid date (YYYY-MM-DD).' };
  const { minStart, maxEnd } = burndownBounds(todayIso);
  if (start < minStart) {
    return {
      valid: false,
      error: `Start date must be within the last 90 days (on or after ${minStart}).`,
    };
  }
  if (start > maxEnd) return { valid: false, error: 'Start date cannot be in the future.' };
  return { valid: true, error: null, start };
}

const dateFormatter = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
});

export function formatBurndownDate(iso: string): string {
  return isIsoDate(iso) ? dateFormatter.format(new Date(iso)) : iso;
}

export function buildBurndownXTicks(
  dates: string[],
  targetTicks = 5
): { label: string; positionPct: number; anchor: 'start' | 'middle' | 'end' }[] {
  const last = dates.length - 1;
  if (last < 0) return [];
  if (last === 0) return [{ label: formatBurndownDate(dates[0]), positionPct: 0, anchor: 'start' }];

  const count = Math.min(dates.length, Math.max(4, Math.min(6, Math.round(targetTicks))));
  const indices = new Set(
    Array.from({ length: count }, (_, i) => Math.round((i * last) / (count - 1)))
  );
  return Array.from(indices, (index) => ({
    label: formatBurndownDate(dates[index]),
    positionPct: (index / last) * 100,
    anchor: index === 0 ? 'start' : index === last ? 'end' : 'middle',
  }));
}

export function buildBurndownYTicks(
  maxValue: number
): { value: number; label: string; positionPct: number }[] {
  const max = Math.max(1, maxValue);
  return Array.from({ length: 5 }, (_, i) => {
    const value = Math.round(max * (1 - i / 4));
    return { value, label: String(value), positionPct: i * 25 };
  });
}
