import { describe, expect, it } from 'vitest';

import { DONE_STATES, INTAKE_STATES, STATE_TONE, STORY_STATES } from './po';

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
];

describe('STORY_STATES', () => {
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
    expect(STATE_TONE['In Review']).toBe('warning');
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
