export const PRIORITY_TONE: Record<number, 'danger' | 'warning' | 'success' | 'neutral'> = {
  1: 'danger',
  2: 'warning',
  3: 'success',
  4: 'neutral',
};

export function priorityLabel(p: number | null): string {
  return { 0: 'None', 1: 'Urgent', 2: 'High', 3: 'Medium', 4: 'Low' }[p ?? 0] ?? '?';
}

export const DONE_STATES = new Set(['Done', 'Canceled', 'Archived', 'Duplicate']);

export const STORY_LABELS = new Set([
  'UI',
  'Infra',
  'Backend',
  'Features',
  'admin.completeautomate.com',
  'completeautomate.com',
  'hestia-api',
]);

export const SECTION_LABEL_TONE: Record<string, 'info' | 'warning' | 'success' | 'primary'> = {
  UI: 'info',
  Infra: 'warning',
  Backend: 'success',
  Features: 'primary',
};

export type StateTone = 'neutral' | 'primary' | 'info' | 'success' | 'warning' | 'danger';

export const STATE_TONE: Record<string, StateTone> = {
  Backlog: 'neutral',
  Pending: 'warning',
  Todo: 'neutral',
  Ready: 'success',
  'In Progress': 'info',
  Blocked: 'danger',
  Done: 'primary',
  Canceled: 'neutral',
  Duplicate: 'neutral',
  Archived: 'neutral',
};
