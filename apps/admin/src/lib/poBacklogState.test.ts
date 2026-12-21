import { describe, expect, it } from 'vitest';
import {
  BACKLOG_VIEW_STATE,
  backlogViewState,
  deriveBacklogViewState,
  derivePOBacklogViewState,
  getBacklogViewState,
  getPOBacklogViewState,
  poBacklogViewState,
  resolveBacklogViewState,
  unwrapBacklogItems,
} from './poBacklogState';

describe('getPOBacklogViewState', () => {
  it('prioritizes loading over errors, rows, and filters', () => {
    const items = { items: [1] };
    expect(
      getPOBacklogViewState({ loading: true, error: true, items, hasActiveFilters: true })
    ).toBe('skeleton');
    expect(getPOBacklogViewState(true, true, items, true)).toBe('skeleton');
  });

  it.each([true, 'boom', new Error('x')])('prioritizes error %s over rows and filters', (error) => {
    expect(getPOBacklogViewState({ error, items: { items: [1] }, hasActiveFilters: true })).toBe(
      'error'
    );
  });

  it.each([false, null, undefined, ''])('proceeds when error is %s', (error) => {
    expect(getPOBacklogViewState({ error, items: [1] })).toBe('list');
  });

  it('distinguishes filtered and unfiltered empty responses', () => {
    const items = { items: [] };
    expect(getPOBacklogViewState({ items, hasActiveFilters: true })).toBe('filtered-empty');
    expect(getPOBacklogViewState({ items, hasActiveFilters: false })).toBe('no-stories-yet');
    expect(getPOBacklogViewState({ items })).toBe('no-stories-yet');
    expect(getPOBacklogViewState({ items: [], hasActiveFilters: true })).toBe('filtered-empty');
    expect(getPOBacklogViewState({ hasActiveFilters: true })).toBe('filtered-empty');
    expect(getPOBacklogViewState({})).toBe('no-stories-yet');
  });

  it('shows rows from wrapped and bare lists regardless of filters', () => {
    const rows = [{ identifier: 'COM-1' }];
    expect(getPOBacklogViewState({ items: { items: rows }, hasActiveFilters: true })).toBe('list');
    expect(getPOBacklogViewState({ items: { items: rows } })).toBe('list');
    expect(getPOBacklogViewState({ items: rows })).toBe('list');
  });

  it('supports positional calls for rows, filtered empty responses, and errors', () => {
    expect(getPOBacklogViewState(false, null, { items: [1] })).toBe('list');
    expect(getPOBacklogViewState(false, null, { items: [] }, true)).toBe('filtered-empty');
    expect(getPOBacklogViewState(false, 'boom', [1], true)).toBe('error');
  });

  it.each([
    derivePOBacklogViewState,
    deriveBacklogViewState,
    getBacklogViewState,
    resolveBacklogViewState,
    poBacklogViewState,
    backlogViewState,
  ])('exposes %s as the same function', (alias) => {
    expect(alias).toBe(getPOBacklogViewState);
    expect(alias({ hasActiveFilters: true })).toBe('filtered-empty');
  });

  it('exports the exact state values', () => {
    expect(BACKLOG_VIEW_STATE).toEqual({
      SKELETON: 'skeleton',
      ERROR: 'error',
      FILTERED_EMPTY: 'filtered-empty',
      NO_STORIES_YET: 'no-stories-yet',
      LIST: 'list',
    });
  });
});

describe('unwrapBacklogItems', () => {
  it('returns the original array from a wrapped or bare list', () => {
    const rows = [1, 2];
    expect(unwrapBacklogItems({ items: rows })).toBe(rows);
    expect(unwrapBacklogItems(rows)).toBe(rows);
  });

  it.each([null, {}, { items: 'invalid' }, 42])('returns no rows for %j', (items) => {
    expect(unwrapBacklogItems(items)).toEqual([]);
  });
});
