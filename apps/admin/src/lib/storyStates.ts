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

export function normalizeStoryState(value: unknown): StoryState | null {
  if (typeof value !== 'string') return null;
  const normalized = value.trim().toLowerCase();
  return STORY_STATES.find((state) => state.toLowerCase() === normalized) ?? null;
}

export type LifecycleGateKey =
  | 'acceptance_criteria'
  | 'parent_main_story'
  | 'valid_v2_state'
  | 'created_by'
  | 'pickup_timestamp'
  | 'finish_timestamp';

export type LifecycleGateFixTarget =
  'acceptance_criteria' | 'parent' | 'state' | 'created_by' | 'started_at' | 'completed_at';

export interface LifecycleGate {
  key: string;
  label: string;
  passed: boolean;
  fixTarget: string;
}

export interface LifecycleStory {
  state?: string | null;
  parent?: string | null;
  parent_id?: string | null;
  acceptance_criteria?: string | string[] | null;
  description?: string | null;
  specs?: { acceptance_criteria?: string | string[] | null } | null;
  created_by?: string | null;
  started_at?: string | null;
  completed_at?: string | null;
  picked_at?: string | null;
  finished_at?: string | null;
  pickup_timestamp?: string | null;
  finish_timestamp?: string | null;
  [key: string]: unknown;
}

function hasText(value: unknown): boolean {
  return typeof value === 'string' && value.trim().length > 0;
}

function hasDescriptionCriteria(description: LifecycleStory['description']): boolean {
  if (typeof description !== 'string') return false;
  const acceptanceHeading =
    /^[ \t]{0,3}##[ \t]+(?:2\.[ \t]+)?acceptance[ \t]+criteria(?:[ \t]+#+)?[ \t]*$/i;
  return description.split(/(?=^[ \t]{0,3}#{1,2}[ \t]+)/m).some((section) => {
    const [heading = '', ...body] = section.split(/\r?\n/);
    return acceptanceHeading.test(heading) && body.some(hasText);
  });
}

export function evaluateLifecycleGates(story: LifecycleStory | null | undefined): LifecycleGate[] {
  const state = normalizeStoryState(story?.state);
  const criteria = story?.acceptance_criteria;

  return [
    {
      key: 'acceptance_criteria',
      label: 'Acceptance criteria present',
      passed:
        (Array.isArray(criteria) ? criteria.some(hasText) : hasText(criteria)) ||
        hasDescriptionCriteria(story?.description),
      fixTarget: 'acceptance_criteria',
    },
    {
      key: 'parent_main_story',
      label: 'Parent main-story assigned',
      passed: hasText(story?.parent) || hasText(story?.parent_id),
      fixTarget: 'parent',
    },
    {
      key: 'valid_v2_state',
      label: 'Valid v2 state',
      passed: state !== null,
      fixTarget: 'state',
    },
    {
      key: 'created_by',
      label: 'Created-by populated',
      passed: hasText(story?.created_by),
      fixTarget: 'created_by',
    },
    {
      key: 'pickup_timestamp',
      label: 'Pickup timestamp when In Review',
      passed:
        state !== STORY_STATE.IN_REVIEW ||
        hasText(story?.started_at ?? story?.picked_at ?? story?.pickup_timestamp),
      fixTarget: 'started_at',
    },
    {
      key: 'finish_timestamp',
      label: 'Finish timestamp when Done',
      passed:
        state !== STORY_STATE.DONE ||
        hasText(story?.completed_at ?? story?.finished_at ?? story?.finish_timestamp),
      fixTarget: 'completed_at',
    },
  ] satisfies (LifecycleGate & { key: LifecycleGateKey; fixTarget: LifecycleGateFixTarget })[];
}
