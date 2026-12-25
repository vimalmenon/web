const PROFILE_LABELS: Record<string, string> = {
  admin: 'Admin',
  completeautomate: 'Complete Automate',
  vimalmenon: 'Vimal Menon',
};

export const STORY_STATE = {
  BACKLOG: 'Backlog',
  TODO: 'Todo',
  PENDING: 'Pending',
  GROOMING: 'Grooming',
  READY: 'Ready',
  IN_PROGRESS: 'In Progress',
  IN_REVIEW: 'In Review',
  BLOCKED: 'Blocked',
  DONE: 'Done',
  CANCELED: 'Canceled',
  DUPLICATE: 'Duplicate',
  ARCHIVED: 'Archived',
} as const;

export const STORY_STATES = [
  STORY_STATE.BACKLOG,
  STORY_STATE.TODO,
  STORY_STATE.PENDING,
  STORY_STATE.GROOMING,
  STORY_STATE.READY,
  STORY_STATE.IN_PROGRESS,
  STORY_STATE.IN_REVIEW,
  STORY_STATE.BLOCKED,
  STORY_STATE.DONE,
  STORY_STATE.CANCELED,
  STORY_STATE.DUPLICATE,
  STORY_STATE.ARCHIVED,
] as const;

export const V2_STORY_STATES = STORY_STATES;
export const LIFECYCLE_V2_STATES = STORY_STATES;
export type StoryState = (typeof STORY_STATES)[number];

export const DONE_STATES = new Set<string>([
  STORY_STATE.DONE,
  STORY_STATE.CANCELED,
  STORY_STATE.ARCHIVED,
  STORY_STATE.DUPLICATE,
]);
export const TERMINAL_STATES = DONE_STATES;

export const PRIORITY_TONE: Record<number, 'danger' | 'warning' | 'success' | 'neutral'> = {
  1: 'danger',
  2: 'warning',
  3: 'success',
  4: 'neutral',
};

export function priorityLabel(p: number | null): string {
  return { 0: 'None', 1: 'Urgent', 2: 'High', 3: 'Medium', 4: 'Low' }[p ?? 0] ?? '?';
}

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
  'Governance',
  'Compliance',
  'Security',
  'Audit',
  'Policy',
]);

export const SECTION_LABEL_TONE: Record<
  string,
  'info' | 'warning' | 'success' | 'primary' | 'danger'
> = {
  UI: 'info',
  Infra: 'warning',
  Backend: 'success',
  Features: 'primary',
  Governance: 'warning',
  Compliance: 'warning',
  Security: 'danger',
  Audit: 'info',
  Policy: 'primary',
};

export type StateTone = 'neutral' | 'primary' | 'info' | 'success' | 'warning' | 'danger';

export const STATE_TONE: Record<StoryState, StateTone> = {
  [STORY_STATE.BACKLOG]: 'neutral',
  [STORY_STATE.PENDING]: 'warning',
  [STORY_STATE.TODO]: 'neutral',
  [STORY_STATE.GROOMING]: 'info',
  [STORY_STATE.READY]: 'success',
  [STORY_STATE.IN_PROGRESS]: 'info',
  [STORY_STATE.IN_REVIEW]: 'warning',
  [STORY_STATE.BLOCKED]: 'danger',
  [STORY_STATE.DONE]: 'primary',
  [STORY_STATE.CANCELED]: 'neutral',
  [STORY_STATE.DUPLICATE]: 'neutral',
  [STORY_STATE.ARCHIVED]: 'neutral',
};

export function getStoryStateTone(state: string | null | undefined): StateTone | undefined {
  const knownState = STORY_STATES.find((value) => value === state);
  return knownState === undefined ? undefined : STATE_TONE[knownState];
}

export type AgentType = 'homelab' | 'macbook' | 'other';

export const AGENT_TONE: Record<AgentType, 'info' | 'primary' | 'neutral'> = {
  homelab: 'info',
  macbook: 'primary',
  other: 'neutral',
};

/** Story profile labels — mirrors shared/profiles.py in micro-army. */
export const PROFILE_LABEL_PREFIX = 'profile:';

export const PROFILE_OPTIONS: { value: string; label: string }[] = [
  { value: 'admin', label: PROFILE_LABELS.admin },
  { value: 'completeautomate', label: PROFILE_LABELS.completeautomate },
  { value: 'vimalmenon', label: PROFILE_LABELS.vimalmenon },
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
