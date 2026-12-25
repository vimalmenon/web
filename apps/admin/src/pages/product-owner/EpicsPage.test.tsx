import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
// @ts-expect-error The admin app does not include Node typings; this is a test-only import.
import fs from 'node:fs';
// @ts-expect-error The admin app does not include Node typings; this is a test-only import.
import path from 'node:path';
// @ts-expect-error The admin app does not include Node typings; this is a test-only import.
import { fileURLToPath } from 'node:url';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import EpicsPage from './EpicsPage';
import { getRoadmap, getTraceability, syncRoadmap } from '../../lib/helios';
import type { Roadmap, Traceability } from '../../lib/helios';

vi.mock('../../lib/helios', () => ({
  getRoadmap: vi.fn(),
  syncRoadmap: vi.fn(),
  getTraceability: vi.fn(),
}));

vi.mock('../../lib/po', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../lib/po')>()),
  storyProfile: () => null,
  DONE_STATES: new Set(['Done', 'Canceled']),
  STATE_TONE: {},
  PRIORITY_TONE: { 1: 'danger', 2: 'warning', 3: 'info', 4: 'neutral' },
  STORY_LABELS: new Set(),
  SECTION_LABEL_TONE: {},
  priorityLabel: (priority: number) => `Priority ${priority}`,
}));

vi.mock('../../lib/storyFeatures', () => ({
  useStoryFeatures: () => ({
    features: {},
    loading: false,
    error: false,
    featureFor: () => null,
  }),
}));

const roadmap: Roadmap = {
  epics: [
    {
      identifier: 'COM-100',
      title: 'Epic Alpha',
      stories: [
        {
          identifier: 'COM-1',
          title: 'First story',
          priority: 2,
          state: 'In Progress',
          labels: [],
          description: 'First story description',
        },
        {
          identifier: 'COM-2',
          title: 'Second story',
          priority: 1,
          state: 'Todo',
          labels: ['billing'],
          description: '',
        },
      ],
    },
  ],
  orphans: [],
};

const traceability: Traceability = {
  epics: [
    {
      identifier: 'COM-100',
      title: 'Epic Alpha',
      stories: [
        {
          identifier: 'COM-1',
          title: 'First story',
          priority: 2,
          state: 'In Progress',
          labels: [],
          dependencies: [],
        },
        {
          identifier: 'COM-2',
          title: 'Second story',
          priority: 1,
          state: 'Todo',
          labels: ['billing'],
          dependencies: [{ identifier: 'COM-1', title: 'First story', cross_epic: false }],
        },
      ],
    },
  ],
  orphans: [],
  dependencies: [{ source: 'COM-2', target: 'COM-1', cross_epic: false }],
  shared_dependencies: [
    {
      name: 'Postgres',
      status: 'healthy',
      consumers: [{ identifier: 'COM-100', title: 'Epic Alpha' }],
    },
  ],
};

function LocationProbe() {
  const location = useLocation();
  return (
    <div data-testid="location">{`${location.pathname}${location.search}${location.hash}`}</div>
  );
}

function renderPage(path = '/product-owner/epics') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <EpicsPage />
      <LocationProbe />
    </MemoryRouter>
  );
}

beforeAll(() => {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation((query) => ({
      matches: false,
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
});

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getRoadmap).mockResolvedValue(roadmap);
  vi.mocked(getTraceability).mockResolvedValue(traceability);
  vi.mocked(syncRoadmap).mockResolvedValue(roadmap);
});

afterEach(cleanup);

describe('EpicsPage', () => {
  it('renders the Plan view with Roadmap Overview/Board/List sub-views and ARIA tabs', async () => {
    renderPage();

    const tablist = screen.getByRole('tablist', { name: 'Epic views' });
    expect(within(tablist).getByRole('tab', { name: 'Plan' }).getAttribute('aria-selected')).toBe(
      'true'
    );
    expect(
      within(tablist).getByRole('tab', { name: 'Dependency' }).getAttribute('aria-selected')
    ).toBe('false');

    const planPanel = screen.getByRole('tabpanel', { name: 'Plan' });
    expect((await within(planPanel).findAllByText('Epic Alpha')).length).toBeGreaterThan(0);
    expect(screen.queryByRole('tabpanel', { name: 'Dependency' })).toBeNull();
    expect(within(planPanel).getByRole('button', { name: /Sync to wiki/ })).toBeTruthy();

    const viewTabs = within(planPanel).getByRole('tablist', { name: 'Roadmap view' });
    expect(within(viewTabs).getByRole('tab', { name: 'Overview' })).toBeTruthy();
    expect(within(viewTabs).getByRole('tab', { name: 'Board' })).toBeTruthy();
    expect(within(viewTabs).getByRole('tab', { name: 'List' })).toBeTruthy();

    fireEvent.click(within(viewTabs).getByRole('tab', { name: 'Board' }));
    expect(within(planPanel).getByRole('heading', { name: /Todo/ })).toBeTruthy();
    expect(within(planPanel).getByRole('heading', { name: /In Progress/ })).toBeTruthy();
    expect(within(planPanel).getByRole('heading', { name: /Done/ })).toBeTruthy();

    fireEvent.click(within(viewTabs).getByRole('tab', { name: 'List' }));
    expect(within(planPanel).getAllByText(/Epic Alpha/).length).toBeGreaterThan(0);
  });

  it('renders the Dependency view with dependency edges and shared infrastructure consumers', async () => {
    renderPage('/product-owner/epics?tab=dependency');

    const tablist = screen.getByRole('tablist', { name: 'Epic views' });
    expect(
      within(tablist).getByRole('tab', { name: 'Dependency' }).getAttribute('aria-selected')
    ).toBe('true');
    expect(screen.queryByRole('tabpanel', { name: 'Plan' })).toBeNull();

    const dependencyPanel = screen.getByRole('tabpanel', { name: 'Dependency' });
    expect(await within(dependencyPanel).findByText('Dependency sequencing')).toBeTruthy();
    expect(within(dependencyPanel).getByText('Dependency chain 1')).toBeTruthy();
    expect(within(dependencyPanel).getByText('Blocked by COM-1')).toBeTruthy();
    expect(within(dependencyPanel).getByText('Blocks COM-2')).toBeTruthy();
    expect(within(dependencyPanel).getByText('Depends on')).toBeTruthy();

    const infraHeading = within(dependencyPanel).getByRole('heading', {
      name: 'Epic-to-infrastructure dependency map',
    });
    expect(infraHeading).toBeTruthy();
    fireEvent.click(within(dependencyPanel).getByRole('button', { name: 'COM-100 · Epic Alpha' }));
    expect(
      within(dependencyPanel).getByText(
        /Committing work on COM-100 touches 1 shared infrastructure dependency: Postgres\./
      )
    ).toBeTruthy();
  });

  it('toggles views by click and keyboard arrow navigation while updating ?tab', async () => {
    renderPage();

    const planPanel = screen.getByRole('tabpanel', { name: 'Plan' });
    expect((await within(planPanel).findAllByText('Epic Alpha')).length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole('tab', { name: 'Dependency' }));
    expect(screen.getByRole('tab', { name: 'Dependency' }).getAttribute('aria-selected')).toBe(
      'true'
    );
    expect(screen.getByTestId('location').textContent).toBe('/product-owner/epics?tab=dependency');
    const dependencyPanel = screen.getByRole('tabpanel', { name: 'Dependency' });
    expect(await within(dependencyPanel).findByText('Dependency sequencing')).toBeTruthy();

    const dependencyTab = screen.getByRole('tab', { name: 'Dependency' });
    dependencyTab.focus();
    fireEvent.keyDown(dependencyTab, { key: 'ArrowLeft' });

    await waitFor(() =>
      expect(screen.getByRole('tab', { name: 'Plan' }).getAttribute('aria-selected')).toBe('true')
    );
    expect(screen.getByTestId('location').textContent).toBe('/product-owner/epics?tab=plan');
    expect(
      (await within(screen.getByRole('tabpanel', { name: 'Plan' })).findAllByText('Epic Alpha'))
        .length
    ).toBeGreaterThan(0);
  });

  it('routes /product-owner/epics to EpicsPage and no longer routes RoadmapPage/TraceabilityPage directly', () => {
    const appPath = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../App.tsx');
    const appSource = fs.readFileSync(appPath, 'utf8');
    expect(appSource).toMatch(/path="\/team\/product-owner\/epics"\s+element={<EpicsPage \/>}/);
    expect(appSource).not.toContain('element={<RoadmapPage />}');
    expect(appSource).not.toContain('element={<TraceabilityPage />}');
    expect(appSource).not.toMatch(/path="\/product-owner\/(roadmap|traceability)"/);
  });
});
