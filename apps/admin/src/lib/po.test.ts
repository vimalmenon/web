import { describe, expect, expectTypeOf, it } from 'vitest';

import * as po from './po';
import {
  DONE_STATES,
  INTAKE_STATES,
  STATE_TONE,
  STORY_STATE,
  STORY_STATES,
  type StoryState,
} from './po';
import * as legacy from './storyStates';

const DOCUMENTED_STATES = [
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

describe('STORY_STATES', () => {
  it('uses the canonical state map in documented order', () => {
    const states: readonly StoryState[] = STORY_STATES;
    expectTypeOf<StoryState>().toEqualTypeOf<(typeof DOCUMENTED_STATES)[number]>();
    expect(states).toEqual(Object.values(STORY_STATE));
    expect(states).toEqual(DOCUMENTED_STATES);
  });

  it('shares the same state definitions with legacy imports', () => {
    expect(legacy.STORY_STATE).toBe(po.STORY_STATE);
    expect(legacy.STORY_STATES).toBe(po.STORY_STATES);
    expect(legacy.DONE_STATES).toBe(po.DONE_STATES);
    expect(legacy.TERMINAL_STATES).toBe(po.DONE_STATES);
    expect(legacy.LIFECYCLE_V2_STATES).toBe(po.STORY_STATES);
    expect(legacy.V2_STORY_STATES).toBe(po.STORY_STATES);
  });

  it('is non-empty and has no duplicates', () => {
    expect(STORY_STATES.length).toBe(12);
    expect(new Set(STORY_STATES).size).toBe(STORY_STATES.length);
  });

  it('covers the documented status standard', () => {
    expect(new Set(STORY_STATES)).toEqual(new Set(DOCUMENTED_STATES));
  });

  it('includes all four terminal states', () => {
    for (const state of ['Done', 'Canceled', 'Duplicate', 'Archived']) {
      expect(STORY_STATES).toContain(state);
    }
  });

  it('uses a warning tone for In Review', () => {
    expect(STATE_TONE[STORY_STATE.IN_REVIEW]).toBe('warning');
  });

  it('defines a badge tone for every story state', () => {
    for (const state of STORY_STATES) {
      expect(STATE_TONE[state]).toBeDefined();
    }
  });

  it('looks up API states without changing their case or accepting unknown states', () => {
    expect(po.getStoryStateTone(STORY_STATE.IN_REVIEW)).toBe('warning');
    expect(po.getStoryStateTone('in review')).toBeUndefined();
    expect(po.getStoryStateTone('toString')).toBeUndefined();
  });
});

describe('DONE_STATES', () => {
  it('is a subset of STORY_STATES', () => {
    for (const state of DONE_STATES) {
      expect(STORY_STATES).toContain(state);
    }
  });
});

describe('INTAKE_STATES', () => {
  it('derives the eight non-terminal states from STORY_STATES in order', () => {
    expect(INTAKE_STATES).toEqual([
      'Backlog',
      'Todo',
      'Pending',
      'Grooming',
      'Ready',
      'In Progress',
      'In Review',
      'Blocked',
    ]);
  });

  it('excludes every terminal state', () => {
    for (const state of DONE_STATES) {
      expect(INTAKE_STATES).not.toContain(state);
    }
  });
});
