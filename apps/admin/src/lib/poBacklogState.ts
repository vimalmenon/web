export const BACKLOG_VIEW_STATE = {
  SKELETON: 'skeleton',
  ERROR: 'error',
  FILTERED_EMPTY: 'filtered-empty',
  NO_STORIES_YET: 'no-stories-yet',
  LIST: 'list',
} as const;

export type BacklogViewState = (typeof BACKLOG_VIEW_STATE)[keyof typeof BACKLOG_VIEW_STATE];
export type POBacklogViewState = BacklogViewState;

export interface BacklogViewStateInput {
  loading?: boolean;
  error?: unknown;
  items?: unknown;
  hasActiveFilters?: boolean;
}

export type BacklogListInput = BacklogViewStateInput;

export function unwrapBacklogItems(items: unknown): unknown[] {
  if (Array.isArray(items)) return items;
  if (items && typeof items === 'object' && 'items' in items && Array.isArray(items.items)) {
    return items.items;
  }
  return [];
}

export function getPOBacklogViewState(input: BacklogViewStateInput): BacklogViewState;
export function getPOBacklogViewState(
  loading: boolean,
  error: unknown,
  items: unknown,
  hasActiveFilters?: boolean
): BacklogViewState;
export function getPOBacklogViewState(
  input: BacklogViewStateInput | boolean,
  error?: unknown,
  items?: unknown,
  hasActiveFilters?: boolean
): BacklogViewState {
  const state =
    typeof input === 'boolean' ? { loading: input, error, items, hasActiveFilters } : input;

  if (state.loading) return BACKLOG_VIEW_STATE.SKELETON;
  if (state.error) return BACKLOG_VIEW_STATE.ERROR;
  if (unwrapBacklogItems(state.items).length > 0) return BACKLOG_VIEW_STATE.LIST;
  if (state.hasActiveFilters) return BACKLOG_VIEW_STATE.FILTERED_EMPTY;
  return BACKLOG_VIEW_STATE.NO_STORIES_YET;
}

export {
  getPOBacklogViewState as derivePOBacklogViewState,
  getPOBacklogViewState as deriveBacklogViewState,
  getPOBacklogViewState as getBacklogViewState,
  getPOBacklogViewState as resolveBacklogViewState,
  getPOBacklogViewState as poBacklogViewState,
  getPOBacklogViewState as backlogViewState,
};
