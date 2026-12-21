import { describe, expect, it } from 'vitest';
import { deriveBacklogReadiness, deriveCoverageGaps } from './backlogInsights';
import type { BacklogItem } from './helios';

function story(identifier: string, overrides: Partial<BacklogItem> = {}): BacklogItem {
  return {
    identifier,
    title: `Story ${identifier}`,
    state: 'Todo',
    priority: null,
    assignee: null,
    parent: null,
    url: null,
    labels: [],
    ...overrides,
  };
}

describe('deriveBacklogReadiness', () => {
  it('groups and sorts active stories without mutating the backlog', () => {
    const items = Object.freeze([
      story('T', { priority: 0 }),
      story('P', { state: 'Pending', priority: 2 }),
      story('K', { state: 'Backlog', priority: 2 }),
      story('Z', { state: 'Ready' }),
      story('R', { state: 'Ready', priority: 1 }),
      story('IP', { state: 'In Progress' }),
      story('IR', { state: 'In Review' }),
      story('B', { state: 'Blocked' }),
      story('D', { state: 'Done' }),
      story('C', { state: 'Canceled' }),
      story('G', { state: 'Grooming' }),
      story('N', { state: null }),
    ]);

    const { columns, summary } = deriveBacklogReadiness(items);
    expect(summary).toEqual({ total: 10, ready: 2, blocked: 1, needs_work: 8 });
    expect(columns).toEqual({
      backlog: [items[2], items[1], items[0]],
      ready: [items[4], items[3]],
      inProgress: [items[5]],
      inReview: [items[6]],
      blocked: [items[7]],
    });
  });
});

describe('deriveCoverageGaps', () => {
  it('classifies and sorts gaps using parent relationships and active children', () => {
    const url = 'https://linear.app/team/issue/O-A';
    const coverage = deriveCoverageGaps([
      story('O-Z', { parent: 'NOT-IN-BACKLOG', priority: 2.5 }),
      story('O-C', { priority: 2 }),
      story('O-B', { state: null }),
      story('O-A', { priority: 2, url }),
      story('O-0', { priority: 0 }),
      story('EMPTY', { description: 'Acceptance criteria' }),
      story('DONE-CHILD', { parent: 'EMPTY', state: 'Done' }),
      story('CANCELED-CHILD', { parent: 'EMPTY', state: 'Canceled' }),
      story('MISSING-AC'),
      story('ACTIVE-CHILD', { parent: 'MISSING-AC', state: 'Ready' }),
      story('DONE-PARENT', { state: 'Done' }),
      story('ANOTHER-CHILD', { parent: 'DONE-PARENT' }),
      story('DONE-ORPHAN', { state: 'Canceled' }),
    ]);

    expect(coverage.summary).toEqual({ orphans: 5, empty_epics: 1, epics_missing_ac: 1, total: 7 });
    expect(coverage.orphans.map((item) => item.identifier)).toEqual([
      'O-0',
      'O-A',
      'O-C',
      'O-B',
      'O-Z',
    ]);
    expect(coverage.orphans[1]).toEqual({
      identifier: 'O-A',
      title: 'Story O-A',
      state: 'Todo',
      priority: 2,
      url,
      detail: 'no epic',
    });
    expect(coverage.empty_epics).toMatchObject([
      { identifier: 'EMPTY', detail: 'no active stories' },
    ]);
    expect(coverage.epics_missing_ac).toMatchObject([
      { identifier: 'MISSING-AC', detail: 'missing acceptance criteria' },
    ]);
  });

  it('reports no gaps when epics have active children and acceptance criteria in any case', () => {
    expect(
      deriveCoverageGaps([
        story('EPIC', { description: '## ACCEPTANCE Criteria\n- Covered' }),
        story('CHILD', { parent: 'EPIC' }),
      ])
    ).toEqual({
      orphans: [],
      empty_epics: [],
      epics_missing_ac: [],
      summary: { orphans: 0, empty_epics: 0, epics_missing_ac: 0, total: 0 },
    });
  });
});
