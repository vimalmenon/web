import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { setupServer } from 'msw/node';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import AgentDetail from './AgentDetail';
import Agents from './Agents';
import { BreadcrumbProvider } from '../context/BreadcrumbContext';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { AGENTS } from '../lib/agents';
import { ACTIVE_PROFILE_STORAGE_KEY, ActiveProfileProvider } from '../lib/activeProfile';
import { API_BASE } from '../lib/helios';
import { handlers } from '../mocks/handlers';
import { AGENT_TOOLS } from '../nav/hubs';

vi.mock('../lib/helios', async (importOriginal) => ({
  ...(await importOriginal()),
  listItems: vi.fn().mockResolvedValue([]),
}));

vi.mock('../lib/workflowSteps', async (importOriginal) => ({
  ...(await importOriginal()),
  listWorkflowSteps: vi.fn().mockResolvedValue([]),
}));

vi.mock('../lib/agentSelfImprovement', async (importOriginal) => ({
  ...(await importOriginal()),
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

const server = setupServer(...handlers);
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});
afterAll(() => server.close());

function renderAgentDetail(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <BreadcrumbProvider>
        <Breadcrumbs />
        <Routes>
          <Route path="/agents/:id" element={<AgentDetail />} />
        </Routes>
      </BreadcrumbProvider>
    </MemoryRouter>
  );
}

describe('AgentDetail', () => {
  it('renders the shared skill groups with both endpoints scoped to the active profile', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    localStorage.setItem(ACTIVE_PROFILE_STORAGE_KEY, 'completeautomate');
    render(
      <MemoryRouter initialEntries={['/agents/oracle']}>
        <ActiveProfileProvider>
          <Routes>
            <Route path="/agents/:id" element={<AgentDetail />} />
          </Routes>
        </ActiveProfileProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(`${API_BASE}/agents`, expect.any(Object));
    });

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(
        `${API_BASE}/api/v1/agent-skills/oracle/summary?profile=completeautomate`,
        expect.any(Object)
      );
      expect(fetchSpy).toHaveBeenCalledWith(
        `${API_BASE}/api/v1/agent-objectives/oracle?profile=completeautomate`,
        expect.any(Object)
      );
    });
    const panel = within(screen.getByTestId('agent-skills-panel'));
    for (const name of [
      'Skills created',
      'Enhanced skills',
      'Shared skills',
      'Shared',
      'Inherited',
      'Business objectives',
    ]) {
      expect(await panel.findByRole('heading', { name })).toBeTruthy();
    }
  });

  it.each([
    ['/agents/sophia', 'Ask Sophia', 'Reports to: Oracle'],
    ['/agents/oracle', 'Oracle', 'Reports to no one'],
    ['/agents/seo', 'SEO Agent', 'Reports to: Oracle'],
    ['/agents/content-strategist', 'Content Strategist', 'Reports to: Oracle'],
  ])('renders metadata and reporting line at %s', async (path, name, reportingLine) => {
    renderAgentDetail(path);

    const agent = AGENTS.find((candidate) => candidate.name === name);
    expect(await screen.findByRole('heading', { name, level: 1 })).toBeTruthy();
    expect(screen.getByText(agent!.role)).toBeTruthy();
    expect(screen.getByText(reportingLine)).toBeTruthy();
    expect(screen.getAllByText(agent!.services[0].name).length).toBeGreaterThan(0);
    expect(screen.getByText('Responsibilities')).toBeTruthy();
    expect(screen.getByText('Capabilities')).toBeTruthy();
    expect(screen.getByText('Mapped services')).toBeTruthy();
  });

  it.each(AGENT_TOOLS.filter((tool) => AGENTS.some((agent) => agent.id === tool.id)))(
    'links $id to its tool from the Tools card',
    async ({ id, text, to }) => {
      const suggestions: Partial<Record<string, [string, string]>> = {
        seo: ['SEO suggestions', '/team/seo-agent'],
        'content-strategist': ['Content Strategy suggestions', '/content-strategy'],
      };
      const [name, href] = suggestions[id] ?? [text, to];
      renderAgentDetail(`/agents/${id}`);

      await screen.findByRole('heading', {
        name: AGENTS.find((a) => a.id === id)!.name,
        level: 1,
      });

      const tools = screen.getByRole('heading', { name: 'Tools', level: 2 }).closest('section')!;
      const link = within(tools).getByRole('link', { name });
      expect(link.getAttribute('href')).toBe(href);
      expect(Array.from(link.classList)).toEqual(
        expect.arrayContaining([
          'min-h-11',
          'w-full',
          'sm:w-auto',
          'focus-visible:outline',
          'focus-visible:outline-primary',
          'focus-visible:outline-2',
          'focus-visible:outline-offset-2',
        ])
      );
    }
  );

  it('renders the Tools empty state for an agent without a tool', async () => {
    renderAgentDetail('/agents/sophia');

    await screen.findByRole('heading', { name: 'Ask Sophia', level: 1 });

    const tools = screen.getByRole('heading', { name: 'Tools', level: 2 }).closest('section')!;
    expect(within(tools).getByRole('status').textContent).toBe(
      'No tools registered for this agent.'
    );
    expect(within(tools).queryByRole('link')).toBeNull();
    expect(screen.queryByRole('link', { name: /suggestions/i })).toBeNull();
    expect(screen.getByRole('link', { name: 'Org chart' }).getAttribute('href')).toBe(
      '/agents?tab=org-chart'
    );
  });

  it.each([
    ['/agents/seo', 'SEO Agent', 'SA'],
    ['/agents/content-strategist', 'Content Strategist', 'CS'],
  ])('renders %s details with fallback initials', async (path, name, initials) => {
    renderAgentDetail(path);

    await screen.findByRole('heading', { name, level: 1 });

    const avatar = screen.getByRole('img', { name: `${name} avatar` });
    expect(avatar.tagName).not.toBe('IMG');
    expect(within(avatar).getByText(initials)).toBeTruthy();
  });

  it("renders Sophia's portrait and falls back to initials on image error", async () => {
    renderAgentDetail('/agents/sophia');

    await screen.findByRole('heading', { name: 'Ask Sophia', level: 1 });

    const image = screen.getByRole('img', { name: 'Ask Sophia avatar' });
    expect(image.tagName).toBe('IMG');
    expect(image.getAttribute('src')).toBe('/avatars/sophia.jpg');

    fireEvent.error(image);

    expect(screen.getByText('AS')).toBeTruthy();
  });

  it('links back to the org chart with a mobile touch target and visible focus', async () => {
    renderAgentDetail('/agents/sophia');

    await screen.findByRole('heading', { name: 'Ask Sophia', level: 1 });

    const link = screen.getByRole('link', { name: 'Org chart' });
    expect(link.tagName).toBe('A');
    expect(link.getAttribute('href')).toBe('/agents?tab=org-chart');
    expect(link.className.split(/\s+/)).toEqual(
      expect.arrayContaining([
        'min-h-11',
        'w-full',
        'sm:w-auto',
        'focus-visible:outline-2',
        'focus-visible:outline-offset-2',
        'focus-visible:outline-primary',
      ])
    );
  });

  it('shows a not-found note and keeps the org chart link for an unknown agent', async () => {
    renderAgentDetail('/agents/unknown');

    expect(await screen.findByText('Agent not found.')).toBeTruthy();
    const link = screen.getByRole('link', { name: 'Org chart' });
    expect(link.getAttribute('href')).toBe('/agents?tab=org-chart');
  });

  it('navigates to the detail route when a /agents row is activated by keyboard', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <MemoryRouter initialEntries={['/agents']}>
        <Routes>
          <Route path="/agents" element={<Agents />} />
          <Route path="/agents/:id" element={<AgentDetail />} />
        </Routes>
      </MemoryRouter>
    );

    const [directory] = container.querySelectorAll<HTMLElement>('.grid');
    const link = within(directory).getByRole('link', { name: /Quality Analyst.*Open details/ });
    expect(link.getAttribute('href')).toBe('/agents/quality-analyst');

    link.focus();
    expect(document.activeElement).toBe(link);
    await user.keyboard('{Enter}');

    expect(await screen.findByRole('heading', { name: 'Quality Analyst', level: 1 })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Org chart' }).getAttribute('href')).toBe(
      '/agents?tab=org-chart'
    );
  });

  it('shows a loading skeleton while fetching agents', () => {
    renderAgentDetail('/agents/sophia');
    // Before the fetch resolves, the skeleton should be visible
    expect(screen.getByRole('status', { name: /loading/i })).toBeTruthy();
  });

  it('shows an error note when the agents fetch fails', async () => {
    const { http, HttpResponse } = await import('msw');
    const { setupServer: setupOverrideServer } = await import('msw/node');
    const overrideServer = setupOverrideServer(
      http.get(`${API_BASE}/agents`, () => new HttpResponse(null, { status: 503 }))
    );
    server.close();
    overrideServer.listen({ onUnhandledRequest: 'error' });

    try {
      renderAgentDetail('/agents/sophia');
      expect(await screen.findByRole('alert')).toBeTruthy();
      expect(screen.getByText(/failed to load agents/i)).toBeTruthy();
    } finally {
      overrideServer.close();
      server.listen({ onUnhandledRequest: 'error' });
    }
  });

  it('does not render a page-level breadcrumb (AppShell owns the global breadcrumb)', async () => {
    renderAgentDetail('/agents/sophia');
    await screen.findByRole('heading', { name: 'Ask Sophia', level: 1 });
    expect(screen.queryByRole('navigation', { name: 'Breadcrumb' })).toBeNull();
    expect(screen.getByRole('link', { name: 'Org chart' })).toBeTruthy();
  });
});
