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

export const STORY_STATES = [
  'Backlog',
  'Todo',
  'Pending',
  'Grooming',
  'Ready',
  'In Progress',
  'In Review',
  'Blocked',
  'Done',
  'Canceled',
  'Duplicate',
  'Archived',
] as const;

export type StoryState = (typeof STORY_STATES)[number];

// Non-terminal states a story can be created into via the intake form.
export const INTAKE_STATES: readonly StoryState[] = STORY_STATES.filter(
  (state) => !DONE_STATES.has(state)
);

// Backlog status-filter keys: two special views ('all', 'active') plus a curated
// set of state-derived keys whose labels track STORY_STATES above.
export type BacklogFilter =
  'all' | 'active' | 'todo' | 'grooming' | 'ready' | 'inprogress' | 'inreview' | 'blocked' | 'done';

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
  Grooming: 'info',
  Ready: 'success',
  'In Progress': 'info',
  'In Review': 'warning',
  Blocked: 'danger',
  Done: 'primary',
  Canceled: 'neutral',
  Duplicate: 'neutral',
  Archived: 'neutral',
};

export type AgentType = 'homelab' | 'macbook' | 'other';

export const AGENT_TONE: Record<AgentType, 'info' | 'primary' | 'neutral'> = {
  homelab: 'info',
  macbook: 'primary',
  other: 'neutral',
};

/** Story profile labels — mirrors shared/profiles.py in micro-army. */
export const PROFILE_LABEL_PREFIX = 'profile:';

export const PROFILE_OPTIONS: { value: string; label: string }[] = [
  { value: 'admin', label: 'Admin' },
  { value: 'completeautomate', label: 'Completeautomate' },
  { value: 'vimalmenon', label: 'Vimalmenon' },
];

export const STORY_PROFILES = PROFILE_OPTIONS.map((option) => option.value);

export const DEFAULT_STORY_PROFILE = 'admin';

/** The profile a story belongs to, from its `profile:<name>` label, or null. */
export function storyProfile(labels: string[] | null | undefined): string | null {
  const label = (labels ?? []).find((value) => value.startsWith(PROFILE_LABEL_PREFIX));
  return label ? label.slice(PROFILE_LABEL_PREFIX.length) : null;
}

/** True when the story belongs to `profile`; 'all' (or unset) matches everything. */
export function matchesProfileFilter(
  item: { labels?: string[] | null },
  profile: string | null | undefined
): boolean {
  if (!profile || profile === 'all') return true;
  return storyProfile(item.labels) === profile;
}
