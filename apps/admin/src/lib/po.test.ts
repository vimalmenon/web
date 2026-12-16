import { describe, expect, it } from 'vitest';

import { DONE_STATES, INTAKE_STATES, STORY_STATES } from './po';

const DOCUMENTED_STATES = [
  'Backlog',
  'Todo',
  'Pending',
  'Grooming',
  'Ready',
  'In Progress',
  'Blocked',
  'Done',
  'Canceled',
  'Duplicate',
  'Archived',
];

describe('STORY_STATES', () => {
  it('is non-empty and has no duplicates', () => {
    expect(STORY_STATES.length).toBe(11);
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
});

describe('DONE_STATES', () => {
  it('is a subset of STORY_STATES', () => {
    for (const state of DONE_STATES) {
      expect(STORY_STATES).toContain(state);
    }
  });
});

describe('INTAKE_STATES', () => {
  it('derives the seven non-terminal states from STORY_STATES in order', () => {
    expect(INTAKE_STATES).toEqual([
      'Backlog',
      'Todo',
      'Pending',
      'Grooming',
      'Ready',
      'In Progress',
      'Blocked',
    ]);
  });

  it('excludes every terminal state', () => {
    for (const state of DONE_STATES) {
      expect(INTAKE_STATES).not.toContain(state);
    }
  });
});
