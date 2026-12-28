import type { BacklogItem, CoverageGapItem, CoverageGaps, CoverageGapsSummary } from './helios';
import { DONE_STATES, STORY_STATE } from './po';

export interface BacklogReadinessColumns {
  backlog: BacklogItem[];
  ready: BacklogItem[];
  inProgress: BacklogItem[];
  inReview: BacklogItem[];
  blocked: BacklogItem[];
}

export interface BacklogReadinessLens {
  summary: { total: number; ready: number; blocked: number; needs_work: number };
  columns: BacklogReadinessColumns;
}

function isActive(item: BacklogItem) {
  return !DONE_STATES.has(item.state ?? '');
}

function readinessPriority(priority: BacklogItem['priority']) {
  return typeof priority === 'number' && priority > 0 ? priority : 99;
}

export function deriveBacklogReadiness(items: readonly BacklogItem[]): BacklogReadinessLens {
  const active = items.filter(isActive);
  active.sort(
    (a, b) =>
      readinessPriority(a.priority) - readinessPriority(b.priority) ||
      a.identifier.localeCompare(b.identifier)
  );
  const columns: BacklogReadinessColumns = {
    backlog: active.filter((item) =>
      [STORY_STATE.BACKLOG, STORY_STATE.TODO, STORY_STATE.PENDING].some(
        (state) => state === item.state
      )
    ),
    ready: active.filter((item) => item.state === STORY_STATE.READY),
    inProgress: active.filter((item) => item.state === STORY_STATE.IN_PROGRESS),
    inReview: active.filter((item) => item.state === STORY_STATE.IN_REVIEW),
    blocked: active.filter((item) => item.state === STORY_STATE.BLOCKED),
  };
  return {
    summary: {
      total: active.length,
      ready: columns.ready.length,
      blocked: columns.blocked.length,
      needs_work: active.length - columns.ready.length,
    },
    columns,
  };
}

function gap(item: BacklogItem, detail: string): CoverageGapItem {
  return {
    identifier: item.identifier,
    title: item.title,
    state: item.state ?? null,
    priority: item.priority ?? null,
    url: item.url ?? null,
    detail,
  };
}

function coveragePriority(priority: CoverageGapItem['priority']) {
  return typeof priority === 'number' && Number.isInteger(priority) ? priority : 99;
}

export function deriveCoverageGaps(items: readonly BacklogItem[]): CoverageGaps {
  const parentIds = new Set(items.map((item) => item.parent).filter(Boolean));
  const epicIds = new Set(
    items.filter((item) => parentIds.has(item.identifier)).map((item) => item.identifier)
  );
  const active = items.filter(isActive);
  const activeParentIds = new Set(active.map((item) => item.parent));
  const orphans: CoverageGapItem[] = [];
  const empty_epics: CoverageGapItem[] = [];
  const epics_missing_ac: CoverageGapItem[] = [];

  for (const item of active) {
    if (epicIds.has(item.identifier)) {
      if (!activeParentIds.has(item.identifier)) {
        empty_epics.push(gap(item, 'no active stories'));
      } else if (!(item.description ?? '').toLowerCase().includes('acceptance criteria')) {
        epics_missing_ac.push(gap(item, 'missing acceptance criteria'));
      }
    } else if (!item.parent || !epicIds.has(item.parent)) {
      orphans.push(gap(item, 'no epic'));
    }
  }

  for (const gaps of [orphans, empty_epics, epics_missing_ac]) {
    gaps.sort(
      (a, b) =>
        coveragePriority(a.priority) - coveragePriority(b.priority) ||
        a.identifier.localeCompare(b.identifier)
    );
  }
  const summary: CoverageGapsSummary = {
    orphans: orphans.length,
    empty_epics: empty_epics.length,
    epics_missing_ac: epics_missing_ac.length,
    total: orphans.length + empty_epics.length + epics_missing_ac.length,
  };
  return { orphans, empty_epics, epics_missing_ac, summary };
}

/**
 * Derive a human-readable reason why a story is not yet pickable.
 * Returns null if the story is pickable (in Ready state with acceptance criteria).
 */
export function derivePendingReason(story: {
  state: string | null;
  description?: string | null;
  acceptance_criteria?: string | null;
  blocked_by?: string[];
  assignee?: string | null;
}): string | null {
  if (!story.state) return 'No state set';
  
  // If in Ready state, it's pickable
  if (story.state === 'Ready') return null;
  
  // Check for blocking issues
  if (story.blocked_by && story.blocked_by.length > 0) {
    return `Blocked by ${story.blocked_by.join(', ')}`;
  }
  
  // Check for missing acceptance criteria
  if (!story.acceptance_criteria && !story.description?.includes('Acceptance Criteria')) {
    return 'Missing acceptance criteria';
  }
  
  // State-specific reasons
  switch (story.state) {
    case 'Backlog':
      return 'Not yet prioritized';
    case 'Grooming':
      return 'Being groomed';
    case 'In Progress':
      return 'Already in progress';
    case 'In Review':
      return 'Under review';
    case 'Blocked':
      return 'Blocked';
    case 'Done':
      return 'Already completed';
    default:
      return `In ${story.state} state`;
  }
}
