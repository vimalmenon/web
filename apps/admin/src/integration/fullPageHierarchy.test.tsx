import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { setupServer } from 'msw/node';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import AppShell from '../components/AppShell';
import { BreadcrumbProvider } from '../context/BreadcrumbContext';
import { ACTIVE_PROFILE_STORAGE_KEY, ActiveProfileProvider } from '../lib/activeProfile';
import { getScopeProfileState, listFocusAreas, type ScopeProfileState } from '../lib/oracle';
import * as fixtures from '../mocks/fixtures';
import { handlers } from '../mocks/handlers';
import AgentDetail from '../pages/AgentDetail';
import EpicDetailPage from '../pages/EpicDetailPage';
import StoryDetailPage from '../pages/StoryDetailPage';

const { storySpecs, poState } = vi.hoisted(() => ({
  storySpecs: {
    identifier: 'COM-101',
    acceptance_criteria: 'Hierarchy integration acceptance criteria',
    test_notes: '',
    copilot_prompt: '',
    blocked_by: [],
    test_evidence: [],
    started_at: null,
    completed_at: null,
  },
  poState: {
    backlog: [] as unknown[],
    loadingBacklog: false,
    backlogLoadError: false,
    refreshBacklog: vi.fn(),
    loadDependencies: vi.fn(),
  },
}));

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({ error: null, signOut: vi.fn() }),
}));

vi.mock('../auth/cognito', () => ({
  getCognitoEmail: vi.fn().mockResolvedValue(''),
}));

vi.mock('../context/ProductOwnerDataContext', () => ({
  useProductOwnerData: () => poState,
}));

vi.mock('../lib/helios', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../lib/helios')>()),
  getWikiArticle: vi.fn().mockResolvedValue({ title: '' }),
  getAuditEntries: vi.fn().mockResolvedValue([]),
  getStorySpecs: vi.fn().mockResolvedValue(storySpecs),
  setStorySpecs: vi.fn(),
  listItems: vi.fn().mockResolvedValue([]),
}));

vi.mock('../lib/oracle', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../lib/oracle')>()),
  getScopeProfileState: vi.fn(),
  listFocusAreas: vi.fn().mockResolvedValue({
    focuses: ['Platform'],
    active: 'Platform',
    features: { Platform: null },
    inherited: false,
  }),
}));

vi.mock('../lib/api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../lib/api')>()),
  submitAnswer: vi.fn(),
}));

vi.mock('../lib/workflowSteps', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../lib/workflowSteps')>()),
  listWorkflowSteps: vi.fn().mockResolvedValue([]),
}));

vi.mock('../lib/agentSelfImprovement', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../lib/agentSelfImprovement')>()),
  getAgentSelfImprovementSummary: vi.fn().mockResolvedValue({
    generated_at: '2026-12-22T12:00:00+00:00',
    history_days: 14,
    lesson_cap: 20,
    agent_count: 0,
    agents: [],
    digest_job: {
      last_run_at: null,
      last_status: 'never',
      last_success_at: null,
      last_error: '',
      stale: true,
      stale_hours: 30,
    },
    alerts: [],
    errors: [],
  }),
  getAgentOutcomes: vi.fn().mockResolvedValue([]),
  getAgentLessons: vi.fn().mockResolvedValue([]),
  retireAgentLesson: vi.fn(),
}));

const profileState: ScopeProfileState = {
  profiles: [
    { name: 'admin', label: 'Admin' },
    { name: 'completeautomate', label: 'Complete Automate' },
    { name: 'vimalmenon', label: 'Vimal Menon' },
  ].map((profile) => ({
    ...profile,
    scope_text: '',
    in_scope: [],
    out_of_scope: [],
    created_at: null,
    updated_at: null,
  })),
  activeProfile: 'admin',
  allocations: { admin: 20, vimalmenon: 30, completeautomate: 50 },
};

const server = setupServer(...handlers);

beforeAll(() => {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation((media: string) => ({
      matches: false,
      media,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
  server.listen({ onUnhandledRequest: 'error' });
});

beforeEach(() => {
  localStorage.clear();
  localStorage.setItem(ACTIVE_PROFILE_STORAGE_KEY, 'admin');
  poState.backlog = fixtures.backlog;
  poState.loadingBacklog = false;
  poState.backlogLoadError = false;
  vi.mocked(getScopeProfileState).mockReset().mockResolvedValue(profileState);
  vi.mocked(listFocusAreas)
    .mockReset()
    .mockResolvedValue({
      focuses: ['Platform'],
      active: 'Platform',
      features: { Platform: null },
      inherited: false,
    });
  poState.refreshBacklog.mockReset().mockResolvedValue(undefined);
  poState.loadDependencies.mockReset().mockResolvedValue(undefined);
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

afterAll(() => server.close());

function renderHierarchy(initialPath: string) {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <ActiveProfileProvider>
        <BreadcrumbProvider>
          <AppShell>
            <Routes>
              <Route path="/work/epics" element={<h1>Epics directory</h1>} />
              <Route path="/work/epics/:epicId" element={<EpicDetailPage />} />
              <Route path="/work/stories/epics/:identifier" element={<StoryDetailPage />} />
              <Route path="/stories/backlog" element={<h1>Story backlog</h1>} />
              <Route path="/agents" element={<h1>AI Team directory</h1>} />
              <Route path="/agents/:id" element={<AgentDetail />} />
            </Routes>
          </AppShell>
        </BreadcrumbProvider>
      </ActiveProfileProvider>
    </MemoryRouter>
  );
}

function expectSingleShellLandmarks() {
  expect(screen.getAllByRole('main')).toHaveLength(1);
  expect(screen.getAllByRole('navigation', { name: 'Breadcrumb' })).toHaveLength(1);
  expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
  const main = screen.getByRole('main');
  expect(within(main).getAllByRole('heading', { level: 1 })).toHaveLength(1);
  expect(within(main).getAllByRole('banner')).toHaveLength(1);
  expect(within(main).getAllByRole('navigation', { name: 'Breadcrumb' })).toHaveLength(1);
}

function expectInsideAdminPageShell(element: HTMLElement) {
  expect(element.closest('.min-w-0.w-full.max-w-full')).toBeTruthy();
  expect(within(screen.getByRole('main')).getByRole('heading', { level: 1 })).toBe(element);
}

describe('full page hierarchy integration', () => {
  it('renders AppShell → AdminPageShell → EpicDetailPage with one breadcrumb and one page header', async () => {
    renderHierarchy('/work/epics/COM-101');

    const heading = await screen.findByRole('heading', { name: 'Epic overview', level: 1 });
    expectSingleShellLandmarks();
    expectInsideAdminPageShell(heading);
    expect(
      await screen.findByRole('heading', { name: /Add mock API mode for admin demos/i })
    ).toBeTruthy();

    const main = screen.getByRole('main');
    expect(within(main).getByRole('navigation', { name: 'Breadcrumb' })).toBeTruthy();
    expect(within(main).getByRole('heading', { level: 1, name: 'Epic overview' })).toBeTruthy();

    fireEvent.click(screen.getByRole('link', { name: 'All Epics' }));
    expect(await screen.findByRole('heading', { name: 'Epics directory' })).toBeTruthy();
  });

  it('renders AppShell → AdminPageShell → StoryDetailPage with one breadcrumb and one page header', async () => {
    renderHierarchy('/work/stories/epics/COM-101');

    const heading = await screen.findByRole('heading', {
      name: 'COM-101 — Add mock API mode for admin demos',
      level: 1,
    });
    expectSingleShellLandmarks();
    expectInsideAdminPageShell(heading);
    expect(await screen.findByText(storySpecs.acceptance_criteria)).toBeTruthy();
    expect(screen.getByRole('navigation', { name: 'Story pages' })).toBeTruthy();

    fireEvent.click(screen.getByRole('link', { name: 'Back to backlog' }));
    expect(await screen.findByRole('heading', { name: 'Story backlog' })).toBeTruthy();
    expect(screen.getAllByRole('navigation', { name: 'Breadcrumb' })).toHaveLength(1);
  });

  it('renders AppShell → AdminPageShell → AgentDetail with one breadcrumb and one page header', async () => {
    renderHierarchy('/agents/sophia');

    const heading = await screen.findByRole('heading', { name: 'Ask Sophia', level: 1 });
    expectSingleShellLandmarks();
    expectInsideAdminPageShell(heading);
    expect(screen.getByText('Knowledge Assistant')).toBeTruthy();

    fireEvent.click(screen.getByRole('link', { name: 'Org chart' }));
    expect(await screen.findByRole('heading', { name: 'AI Team directory' })).toBeTruthy();
    expect(screen.getAllByRole('navigation', { name: 'Breadcrumb' })).toHaveLength(1);
  });

  it('navigates between detail pages through the AppShell sidebar without duplicate landmarks', async () => {
    renderHierarchy('/work/epics/COM-101');
    await screen.findByRole('heading', { name: 'Epic overview', level: 1 });

    const sidebar = screen.getByRole('navigation', { name: 'Sections' });
    fireEvent.click(within(sidebar).getByRole('link', { name: 'AI Team' }));

    expect(await screen.findByRole('heading', { name: 'AI Team directory' })).toBeTruthy();
    expect(screen.getAllByRole('main')).toHaveLength(1);
    expect(screen.getAllByRole('navigation', { name: 'Breadcrumb' })).toHaveLength(1);
  });
});
