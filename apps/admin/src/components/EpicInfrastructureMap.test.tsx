import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import type { SharedDependency, TraceabilityEpic, TraceabilityStory } from '../lib/helios';
import EpicInfrastructureMap from './EpicInfrastructureMap';

afterEach(cleanup);

function story(identifier: string): TraceabilityStory {
  return {
    identifier,
    title: identifier,
    priority: null,
    state: null,
    labels: [],
    dependencies: [],
  };
}

const epics: TraceabilityEpic[] = [
  {
    identifier: 'COM-90',
    title: 'Admin observability',
    stories: [story('COM-901'), story('COM-902')],
  },
  { identifier: 'COM-91', title: 'Billing', stories: [story('COM-911')] },
  { identifier: 'COM-92', title: 'Docs', stories: [] },
];

const sharedDependencies: SharedDependency[] = [
  {
    name: 'Audit event schema',
    status: 'active',
    consumers: [
      { identifier: 'COM-90', title: 'Admin observability' },
      { identifier: 'COM-91', title: 'Billing' },
    ],
  },
  {
    name: 'Postgres',
    status: 'degraded',
    consumers: [{ identifier: 'COM-90', title: 'Admin observability' }],
  },
  { name: 'Redis', status: 'active', consumers: [{ identifier: 'COM-91', title: 'Billing' }] },
];

function renderMap(
  mapEpics: TraceabilityEpic[] = epics,
  dependencies: SharedDependency[] = sharedDependencies
) {
  render(<EpicInfrastructureMap epics={mapEpics} sharedDependencies={dependencies} />);
}

describe('EpicInfrastructureMap', () => {
  it('shows the complete default map and summary', () => {
    renderMap();

    expect(
      screen.getByRole('heading', { name: 'Epic-to-infrastructure dependency map' })
    ).toBeTruthy();
    expect(screen.getByText('3 epics')).toBeTruthy();
    expect(screen.getByText('3 infrastructure')).toBeTruthy();
    expect(screen.getByText('4 links')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'All epics' }).getAttribute('aria-pressed')).toBe(
      'true'
    );
    expect(screen.getByRole('button', { name: /COM-90/ }).getAttribute('aria-pressed')).toBe(
      'false'
    );
    expect(screen.getByRole('button', { name: /COM-91/ }).getAttribute('aria-pressed')).toBe(
      'false'
    );
    expect(screen.getByRole('button', { name: /COM-92/ }).getAttribute('aria-pressed')).toBe(
      'false'
    );
    expect(screen.getAllByText('Audit event schema').length).toBeGreaterThan(0);
    expect(screen.getAllByText('COM-92 · Docs').length).toBeGreaterThan(0);
    expect(screen.getByText('No shared infrastructure linked.')).toBeTruthy();
    expect(
      screen.getByText(
        'Select an epic above to highlight its linked infrastructure and cross-system impact.'
      )
    ).toBeTruthy();
    expect(screen.getAllByText('active').length).toBeGreaterThan(0);
    expect(screen.getAllByText('degraded').length).toBeGreaterThan(0);
    expect(screen.getByText('2 consuming epics')).toBeTruthy();
  });

  it('filters to an epic and explains cross-system impact', () => {
    renderMap();

    fireEvent.click(screen.getByRole('button', { name: /COM-90/ }));

    expect(screen.getByRole('button', { name: /COM-90/ }).getAttribute('aria-pressed')).toBe(
      'true'
    );
    expect(screen.getByRole('button', { name: 'All epics' }).getAttribute('aria-pressed')).toBe(
      'false'
    );
    expect(screen.getByRole('heading', { name: 'Cross-system impact' })).toBeTruthy();
    expect(screen.getByText('2 linked infrastructure')).toBeTruthy();
    expect(screen.getByText(/Audit event schema, Postgres/)).toBeTruthy();
    expect(screen.getByText(/also consumed by 1 other epic/)).toBeTruthy();
    expect(screen.getAllByText('Linked to COM-90')).toHaveLength(2);
    expect(screen.queryByText('Redis')).toBeNull();
  });

  it('shows the no-links state for an epic and restores the full map', () => {
    renderMap();

    fireEvent.click(screen.getByRole('button', { name: /COM-92/ }));
    expect(screen.getByText('No shared infrastructure links for COM-92.')).toBeTruthy();
    expect(
      screen.getByText(/No shared infrastructure links are recorded for COM-92\./)
    ).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'All epics' }));
    expect(screen.getAllByText('Redis').length).toBeGreaterThan(0);
    expect(
      screen.getByText(
        'Select an epic above to highlight its linked infrastructure and cross-system impact.'
      )
    ).toBeTruthy();
  });

  it('renders an empty map', () => {
    renderMap([], []);

    expect(screen.getByText('No epics or shared infrastructure to map.')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'All epics' })).toBeNull();
  });

  it('adds missing consumer epics using identifier fallback', () => {
    renderMap(
      [],
      [{ name: 'Queue', status: null, consumers: [{ identifier: 'COM-99', title: null }] }]
    );

    expect(screen.getByRole('button', { name: 'COM-99 · COM-99' })).toBeTruthy();
    expect(screen.getAllByText('COM-99 · COM-99').length).toBeGreaterThan(0);
    expect(screen.getByText('0 stories')).toBeTruthy();
    expect(screen.getAllByText('Queue').length).toBeGreaterThan(0);
  });

  it('renders infrastructure without consumers', () => {
    renderMap([], [{ name: 'Orphaned service', status: 'healthy', consumers: [] }]);

    expect(screen.getByText('Orphaned service')).toBeTruthy();
    expect(screen.getByText('No consuming epics.')).toBeTruthy();
  });
});
