import { describe, expect, it } from 'vitest';
import type { SharedDependency, TraceabilityEpic } from './helios';
import { buildEpicInfraGraph, getEpicInfrastructure, getInfrastructureEpics } from './epicInfraMap';

const epics: TraceabilityEpic[] = [
  { identifier: 'COM-92', title: 'Docs', stories: [] },
  {
    identifier: 'COM-90',
    title: 'Observability',
    stories: [{} as TraceabilityEpic['stories'][number]],
  },
  { identifier: 'COM-91', title: 'Billing', stories: [] },
];

const sharedDependencies: SharedDependency[] = [
  {
    name: ' Postgres ',
    status: null,
    consumers: [{ identifier: 'COM-90', title: 'Observability' }],
  },
  {
    name: 'Postgres',
    status: 'degraded',
    consumers: [
      { identifier: 'COM-90', title: 'Observability' },
      { identifier: 'COM-99', title: null },
    ],
  },
  {
    name: 'Audit event schema',
    status: 'active',
    consumers: [
      { identifier: 'COM-90', title: 'Observability' },
      { identifier: 'COM-91', title: 'Billing' },
      { identifier: 'COM-91', title: 'Billing' },
    ],
  },
  { name: 'Redis', status: 'planned', consumers: [] },
  { name: '   ', status: 'ignored', consumers: [{ identifier: 'COM-90', title: 'Ignored' }] },
];

describe('buildEpicInfraGraph', () => {
  it('builds sorted epic, infrastructure, and link nodes', () => {
    const graph = buildEpicInfraGraph(epics, sharedDependencies);

    expect(graph.epics).toEqual([
      {
        identifier: 'COM-90',
        title: 'Observability',
        storyCount: 1,
        infrastructureNames: ['Audit event schema', 'Postgres'],
      },
      {
        identifier: 'COM-91',
        title: 'Billing',
        storyCount: 0,
        infrastructureNames: ['Audit event schema'],
      },
      {
        identifier: 'COM-92',
        title: 'Docs',
        storyCount: 0,
        infrastructureNames: [],
      },
      {
        identifier: 'COM-99',
        title: 'COM-99',
        storyCount: 0,
        infrastructureNames: ['Postgres'],
      },
    ]);
    expect(graph.infrastructure).toEqual([
      { name: 'Audit event schema', status: 'active', epicIds: ['COM-90', 'COM-91'] },
      { name: 'Postgres', status: 'degraded', epicIds: ['COM-90', 'COM-99'] },
      { name: 'Redis', status: 'planned', epicIds: [] },
    ]);
    expect(graph.links).toEqual([
      { epicId: 'COM-90', infrastructureName: 'Audit event schema' },
      { epicId: 'COM-90', infrastructureName: 'Postgres' },
      { epicId: 'COM-91', infrastructureName: 'Audit event schema' },
      { epicId: 'COM-99', infrastructureName: 'Postgres' },
    ]);
  });

  it('returns linked nodes in graph order and empty results for unknown or unlinked ids', () => {
    const graph = buildEpicInfraGraph(epics, sharedDependencies);

    expect(getEpicInfrastructure(graph, 'COM-90').map((node) => node.name)).toEqual([
      'Audit event schema',
      'Postgres',
    ]);
    expect(getEpicInfrastructure(graph, 'COM-92')).toEqual([]);
    expect(getEpicInfrastructure(graph, '')).toEqual([]);
    expect(getInfrastructureEpics(graph, 'Postgres').map((epic) => epic.identifier)).toEqual([
      'COM-90',
      'COM-99',
    ]);
    expect(getInfrastructureEpics(graph, 'unknown')).toEqual([]);
  });

  it('keeps the first non-null duplicate status and skips blank names', () => {
    const graph = buildEpicInfraGraph(
      [],
      [
        { name: 'Cache', status: 'healthy', consumers: [] },
        { name: ' Cache ', status: 'degraded', consumers: [] },
        { name: ' ', status: 'active', consumers: [] },
      ]
    );

    expect(graph.infrastructure).toEqual([{ name: 'Cache', status: 'healthy', epicIds: [] }]);
  });
});
