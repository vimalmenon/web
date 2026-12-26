import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { setupServer } from 'msw/node';
import { MemoryRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import Agents from './Agents';
import { AGENTS } from '../lib/agents';
import { AGENT_ROUTES, AGENT_TOOLS } from '../nav/hubs';
import { handlers } from '../mocks/handlers';
import { assertNoFixedWidths } from '../test-utils/responsiveClasses';

const activeProfileState = vi.hoisted(() => ({ current: 'vimalmenon' }));

vi.mock('../lib/activeProfile', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../lib/activeProfile')>();
  return {
    ...actual,
    useActiveProfile: () => ({
      profiles: [],
      activeProfile: activeProfileState.current,
      serverActiveProfile: activeProfileState.current,
      allocations: { admin: 20, vimalmenon: 30, completeautomate: 50 },
      loading: false,
      error: null,
      fallbackNotice: null,
      setActiveProfile: () => {},
      reload: async () => {},
    }),
  };
});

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
}));

const server = setupServer(...handlers);
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
beforeEach(() => {
  activeProfileState.current = 'vimalmenon';
});
afterEach(cleanup);
afterAll(() => server.close());

function Location() {
  return <span data-testid="location">{useLocation().pathname}</span>;
}

function detailLinkName(name: string) {
  return new RegExp(`${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}.*Open details`);
}

const siteReviewAgents = [
  {
    id: 'seo',
    name: 'SEO Agent',
    initials: 'SA',
    role: 'Reviews home.completeautomate.com and vimalmenon.com weekly and on demand, proposing search-visibility improvements',
  },
  {
    id: 'content-strategist',
    name: 'Content Strategist',
    initials: 'CS',
    role: 'Reviews site content weekly and on demand for message clarity, audience fit, page structure, CTA strength, and missing or duplicated topics',
  },
];

describe('Agents', () => {
  it('opens, switches and closes inline member skills without leaving the directory', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/agents']}>
        <Agents />
        <Location />
      </MemoryRouter>
    );
    const oracle = screen.getByRole('button', { name: 'View skills for Oracle' });
    const sophia = screen.getByRole('button', { name: 'View skills for Ask Sophia' });
    const detail = within(oracle.parentElement!).getByRole('link', {
      name: detailLinkName('Oracle'),
    });
    expect(detail.getAttribute('href')).toBe('/agents/oracle');
    expect(detail.contains(oracle)).toBe(false);
    await user.click(oracle);
    expect(oracle.getAttribute('aria-expanded')).toBe('true');
    const panel = screen.getByTestId('agent-skills-panel');
    expect(panel.parentElement?.id).toBe(oracle.getAttribute('aria-controls'));
    for (const name of [
      'Skills created',
      'Enhanced skills',
      'Shared skills',
      'Shared',
      'Inherited',
      'Business objectives',
    ]) {
      expect(await within(panel).findByRole('heading', { name })).toBeTruthy();
    }
    expect(screen.getByTestId('location').textContent).toBe('/agents');

    await user.click(sophia);
    expect(oracle.getAttribute('aria-expanded')).toBe('false');
    expect(sophia.getAttribute('aria-expanded')).toBe('true');
    expect(panel.parentElement?.id).toBe('agent-skills-sophia');
    await within(panel).findByRole('heading', { name: 'Skills created' });
    await user.click(sophia);
    expect(sophia.getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByTestId('agent-skills-panel')).toBeNull();
  });

  it('renders the page heading and agent count', () => {
    render(
      <MemoryRouter>
        <Agents />
      </MemoryRouter>
    );

    expect(screen.getByRole('heading', { name: 'AI Team' })).toBeTruthy();
    expect(screen.getByText('12 agents')).toBeTruthy();
  });

  it('shows only profile-enabled agents for the admin profile', () => {
    activeProfileState.current = 'admin';
    const { container } = render(
      <MemoryRouter>
        <Agents />
      </MemoryRouter>
    );

    expect(screen.getByText('7 agents')).toBeTruthy();
    const [directory] = container.querySelectorAll<HTMLElement>('.grid');
    expect(screen.getAllByText('Product Owner').length).toBeGreaterThan(0);
    expect(within(directory).queryByText('SEO Agent')).toBeNull();
    expect(within(directory).queryByText('Content Strategist')).toBeNull();
    expect(within(directory).queryByText('Blog Writer')).toBeNull();
    expect(within(directory).queryByText('YouTube Script')).toBeNull();
    expect(within(directory).queryByText('Marketing')).toBeNull();
    expect(screen.queryByRole('tab', { name: 'Blog Writer' })).toBeNull();
    expect(screen.queryByRole('tab', { name: 'YouTube Script' })).toBeNull();
  });

  it('shows completeautomate-focused agents without vimalmenon-only tabs', () => {
    activeProfileState.current = 'completeautomate';
    const { container } = render(
      <MemoryRouter>
        <Agents />
      </MemoryRouter>
    );

    expect(screen.getByText('10 agents')).toBeTruthy();
    const [directory] = container.querySelectorAll<HTMLElement>('.grid');
    expect(within(directory).getAllByText('SEO Agent').length).toBeGreaterThan(0);
    expect(within(directory).getAllByText('Content Strategist').length).toBeGreaterThan(0);
    expect(within(directory).queryByText('Blog Writer')).toBeNull();
    expect(within(directory).queryByText('YouTube Script')).toBeNull();
    expect(screen.queryByRole('tab', { name: 'Blog Writer' })).toBeNull();
  });

  it('lists every agent by name', () => {
    render(
      <MemoryRouter>
        <Agents />
      </MemoryRouter>
    );

    for (const name of [
      'Ask Sophia',
      'Product Owner',
      'Quality Analyst',
      'Code Analyst (Apollo)',
      'Oracle',
      'UX Designer',
      'Q&A',
      'Blog Writer',
      'YouTube Script',
      'Marketing',
      'SEO Agent',
      'Content Strategist',
    ]) {
      expect(screen.getAllByText(name).length).toBeGreaterThan(0);
    }
  });

  it('renders portraits and fallback initials in the directory', () => {
    render(
      <MemoryRouter>
        <Agents />
      </MemoryRouter>
    );

    expect(screen.getByRole('img', { name: 'Ask Sophia avatar' }).getAttribute('src')).toBe(
      '/avatars/sophia.jpg'
    );
    expect(screen.getByRole('img', { name: 'Product Owner avatar' }).getAttribute('src')).toBe(
      '/avatars/product-owner.jpg'
    );
    expect(screen.getByRole('img', { name: 'Oracle avatar' }).getAttribute('src')).toBe(
      '/avatars/oracle.jpg'
    );

    for (const initials of ['CA', 'QA', 'UX', 'MK', 'BW', 'YT', 'SA', 'CS']) {
      expect(screen.getAllByText(initials).length).toBeGreaterThan(0);
    }
  });

  it('renders SEO Agent and Content Strategist in the directory with roles and detail links', () => {
    render(
      <MemoryRouter initialEntries={['/agents']}>
        <Agents />
      </MemoryRouter>
    );

    for (const { id, name, role, initials } of siteReviewAgents) {
      const link = screen.getByRole('link', { name: detailLinkName(name) });
      expect(link.getAttribute('href')).toBe(`/agents/${id}`);
      expect(within(link).getByText(role)).toBeTruthy();
      expect(within(link).getByText(initials)).toBeTruthy();
    }
  });

  it('renders both view tabs', () => {
    render(
      <MemoryRouter>
        <Agents />
      </MemoryRouter>
    );

    expect(screen.getByRole('tab', { name: 'Directory' })).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'Org chart' })).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'Manage' })).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'Self-improvement' })).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'Blog Writer' })).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'YouTube Script' })).toBeTruthy();
  });

  it('opens the agent management view from the Manage tab', async () => {
    render(
      <MemoryRouter initialEntries={['/agents?tab=manage']}>
        <Agents />
      </MemoryRouter>
    );

    expect(await screen.findByRole('heading', { name: 'Agent management' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Hierarchy' })).toBeTruthy();
    expect(await screen.findByText('Oracle')).toBeTruthy();
  });

  it('renders the directory and tool cards by default', () => {
    render(
      <MemoryRouter>
        <Agents />
      </MemoryRouter>
    );

    expect(screen.getAllByText('Open tool').length).toBeGreaterThan(0);
    expect(screen.getByText('Tools')).toBeTruthy();
    for (const tool of AGENT_TOOLS) {
      expect(screen.getAllByText(tool.text).length).toBeGreaterThan(0);
    }
  });

  it('labels both Code Analyst cards and adds a separate Apollo tool card', () => {
    render(
      <MemoryRouter>
        <Agents />
      </MemoryRouter>
    );

    expect(screen.getAllByRole('heading', { name: 'Code Analyst (Apollo)' })).toHaveLength(2);
    // Apollo has no agent directory card, only a Tools grid card linking to /team/apollo.
    expect(screen.getAllByRole('heading', { name: 'Apollo' })).toHaveLength(1);
  });

  it('links every agent and tool card to its route', () => {
    const { container } = render(
      <MemoryRouter initialEntries={['/agents']}>
        <Agents />
      </MemoryRouter>
    );

    const [directory, tools] = container.querySelectorAll<HTMLElement>('.grid');
    for (const { grid, name, to } of [
      ...AGENTS.map(({ name, id }) => ({ grid: directory, name, to: `/agents/${id}` })),
      ...AGENT_TOOLS.map(({ text, to }) => ({ grid: tools, name: text, to })),
    ]) {
      const link = within(grid).getByRole('link', {
        name: grid === directory ? detailLinkName(name) : `${name} Open tool`,
      });
      expect(link.tagName).toBe('A');
      expect(link.classList.contains('focus-visible:outline-primary')).toBe(true);
      expect(link.getAttribute('href')).toMatch(/^\/(?!\/)/);
      expect(link.getAttribute('href')).toBe(to);
      expect(link.querySelector('h3')?.textContent).toBe(name);
      expect(within(link).queryByRole('link')).toBeNull();
      expect(within(link).queryByRole('button')).toBeNull();
    }
  });

  it('directory cards expose a sibling tool link without nested anchors', () => {
    const { container } = render(
      <MemoryRouter initialEntries={['/agents']}>
        <Agents />
      </MemoryRouter>
    );

    for (const anchor of container.querySelectorAll('a')) {
      expect(anchor.querySelector('a')).toBeNull();
    }

    const [directory] = container.querySelectorAll<HTMLElement>('.grid');
    for (const [id, agentName, toolLabel, href] of [
      ['seo', 'SEO Agent', 'SEO suggestions', '/team/seo-agent'],
      [
        'content-strategist',
        'Content Strategist',
        'Content Strategy suggestions',
        '/content-strategy',
      ],
      ['oracle', 'Oracle', 'Oracle', '/team/oracle'],
      ['marketing', 'Marketing', 'Marketing', '/leads'],
      ['ux-designer', 'UX Designer', 'UX Designer', '/ux-designer'],
      ['code-analyst', 'Code Analyst (Apollo)', 'Code Analyst (Apollo)', '/team/code-analyst'],
    ]) {
      const detail = within(directory).getByRole('link', { name: detailLinkName(agentName) });
      const tool = screen.getByRole('link', { name: toolLabel });
      expect(detail.getAttribute('href')).toBe(`/agents/${id}`);
      expect(tool.getAttribute('href')).toBe(href);
      expect(tool).not.toBe(detail);
      expect(tool.parentElement).toBe(detail.parentElement);
      expect(detail.contains(tool)).toBe(false);
      expect(tool.contains(detail)).toBe(false);
      expect(Array.from(tool.classList)).toEqual(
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
      expect(detail.classList.contains('focus-visible:outline-primary')).toBe(true);
    }

    const sophia = screen.getByRole('link', { name: detailLinkName('Ask Sophia') });
    expect(within(sophia.parentElement!).getAllByRole('link')).toEqual([sophia]);
  });

  it.each(['SEO suggestions', 'Content Strategy suggestions'])(
    'clicking the directory card link for %s opens the suggestion page',
    async (name) => {
      const user = userEvent.setup();
      render(
        <MemoryRouter initialEntries={['/agents']}>
          <Routes>
            <Route path="/agents" element={<Agents />} />
            <Route path="/team/seo-agent" element={<div>SEO suggestions page</div>} />
            <Route
              path="/content-strategy"
              element={<div>Content Strategy suggestions page</div>}
            />
          </Routes>
        </MemoryRouter>
      );

      await user.click(screen.getByRole('link', { name }));
      expect(screen.getByText(`${name} page`)).toBeTruthy();
    }
  );

  it('links SEO and Content Strategy tool cards to their suggestion pages', () => {
    const { container } = render(
      <MemoryRouter initialEntries={['/agents']}>
        <Agents />
      </MemoryRouter>
    );

    const [, tools] = container.querySelectorAll<HTMLElement>('.grid');
    for (const [id, name, path] of [
      ['seo', 'SEO Open tool', '/team/seo-agent'],
      ['content-strategist', 'Content Strategy Open tool', '/content-strategy'],
    ]) {
      expect(within(tools).getByRole('link', { name }).getAttribute('href')).toBe(path);
      expect(AGENT_ROUTES[id]).toBe(path);
    }
  });

  it('directory agent rows are real anchors reachable by Tab with Enter activation and visible focus', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <MemoryRouter initialEntries={['/agents']}>
        <Routes>
          <Route path="/agents" element={<Agents />} />
          <Route path="/agents/:id" element={<div>Agent detail</div>} />
        </Routes>
      </MemoryRouter>
    );

    const [directory] = container.querySelectorAll<HTMLElement>('.grid');
    const links = AGENTS.map(({ name }) =>
      within(directory).getByRole('link', { name: detailLinkName(name) })
    );
    for (const link of links) {
      expect(link.tagName).toBe('A');
      expect(link.getAttribute('href')).toMatch(/^\//);
      expect(link.tabIndex).toBe(0);
      expect(link.classList.contains('focus-visible:outline')).toBe(true);
      expect(link.classList.contains('focus-visible:outline-primary')).toBe(true);
    }

    const qualityAnalyst = within(directory).getByRole('link', {
      name: detailLinkName('Quality Analyst'),
    });
    for (let i = 0; i < 20 && document.activeElement !== qualityAnalyst; i++) {
      await user.tab();
    }
    expect(document.activeElement).toBe(qualityAnalyst);
    await user.keyboard('{Enter}');
    expect(screen.getByText('Agent detail')).toBeTruthy();
  });

  it.each([
    ['/agents', 'Directory'],
    ['/agents?tab=org-chart', 'Org chart'],
    ['/agents?tab=self-improvement', 'Self-improvement'],
    ['/agents?tab=blog-writer', 'Blog Writer'],
    ['/agents?tab=youtube-script', 'YouTube Script'],
  ])('selects only the requested tab on %s', (path, selected) => {
    render(
      <MemoryRouter initialEntries={[path]}>
        <Agents />
      </MemoryRouter>
    );

    const tabs = within(screen.getByRole('tablist', { name: 'AI Team views' }));
    const current = tabs.getByRole('tab', { name: selected });
    for (const tab of tabs.getAllByRole('tab')) {
      expect(tab.getAttribute('aria-selected')).toBe(tab === current ? 'true' : 'false');
    }
  });

  it('switches to the org chart view', () => {
    render(
      <MemoryRouter>
        <Agents />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('tab', { name: 'Org chart' }));

    const tabs = within(screen.getByRole('tablist', { name: 'AI Team views' }));
    expect(tabs.getAllByRole('tab', { selected: true })).toEqual([
      tabs.getByRole('tab', { name: 'Org chart' }),
    ]);
    expect(tabs.getByRole('tab', { name: 'Directory' }).getAttribute('aria-selected')).toBe(
      'false'
    );
    expect(screen.getByText('5 services')).toBeTruthy();
    expect(screen.getByText('Ask Sophia')).toBeTruthy();
    expect(screen.getByText('Quality Analyst')).toBeTruthy();
    expect(screen.getByRole('img', { name: 'Product Owner avatar' }).getAttribute('src')).toBe(
      '/avatars/product-owner.jpg'
    );
    expect(screen.queryByText('Tools')).toBeNull();
  });

  it('icon-only expand buttons have aria-label and focus indicator', () => {
    render(
      <MemoryRouter initialEntries={['/agents?tab=org-chart']}>
        <Agents />
      </MemoryRouter>
    );

    const button = screen.getByRole('button', { name: /Show details for Ask Sophia/ });
    expect(button.getAttribute('aria-label')).toBe('Show details for Ask Sophia');
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(button.classList.contains('focus-visible:outline-primary')).toBe(true);
  });

  it('shows the Code Analyst label and role on a single collapsed org chart node', () => {
    render(
      <MemoryRouter initialEntries={['/agents?tab=org-chart']}>
        <Agents />
      </MemoryRouter>
    );

    expect(screen.getByText('Code Analyst (Apollo)')).toBeTruthy();
    expect(
      screen.getByRole('button', {
        name: 'Show details for Code Analyst (Apollo)',
        expanded: false,
      })
    ).toBeTruthy();
    expect(screen.getByText(/Code-level decisions.*affected_files.*risk.*effort/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Show details for Apollo' })).toBeNull();
  });

  it('renders SEO Agent and Content Strategist in the org chart under Oracle with role text', () => {
    render(
      <MemoryRouter initialEntries={['/agents?tab=org-chart']}>
        <Agents />
      </MemoryRouter>
    );

    const oracle = screen.getByText('Oracle').closest('li');
    for (const { name, role } of siteReviewAgents) {
      const node = screen.getByText(name).closest('li')!;
      expect(node.parentElement?.closest('li')).toBe(oracle);
      expect(within(node).getByText(role)).toBeTruthy();
      expect(within(node).getByRole('button', { name: `Show details for ${name}` })).toBeTruthy();
    }

    fireEvent.click(screen.getByRole('button', { name: 'Show details for SEO Agent' }));
    expect(screen.getByText('Crawl home.completeautomate.com and vimalmenon.com')).toBeTruthy();
  });

  it('switches to the blog writer view', () => {
    render(
      <MemoryRouter>
        <Agents />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('tab', { name: 'Blog Writer' }));

    expect(screen.getByText('New blog post — start as an idea')).toBeTruthy();
  });

  it('switches to the YouTube Script view', () => {
    render(
      <MemoryRouter>
        <Agents />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('tab', { name: 'YouTube Script' }));

    expect(screen.getByText('New YouTube script — start as an idea')).toBeTruthy();
  });

  it('redirects the old org chart route to the org chart tab', () => {
    render(
      <MemoryRouter initialEntries={['/agents/org-chart']}>
        <Routes>
          <Route
            path="/agents/org-chart"
            element={<Navigate to="/agents?tab=org-chart" replace />}
          />
          <Route path="/agents" element={<Agents />} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('5 services')).toBeTruthy();
  });

  it('redirects the old blog writer route to the blog writer tab', () => {
    render(
      <MemoryRouter initialEntries={['/blog-writer']}>
        <Routes>
          <Route path="/blog-writer" element={<Navigate to="/agents?tab=blog-writer" replace />} />
          <Route path="/agents" element={<Agents />} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('New blog post — start as an idea')).toBeTruthy();
  });

  it('redirects the old YouTube Script route to the YouTube Script tab', () => {
    render(
      <MemoryRouter initialEntries={['/youtube-script']}>
        <Routes>
          <Route
            path="/youtube-script"
            element={<Navigate to="/agents?tab=youtube-script" replace />}
          />
          <Route path="/agents" element={<Agents />} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('New YouTube script — start as an idea')).toBeTruthy();
  });

  it('renders the Knowledge Assistant role as visible text in both views', () => {
    const { unmount } = render(
      <MemoryRouter>
        <Agents />
      </MemoryRouter>
    );

    const directoryRole = screen.getByText('Knowledge Assistant');
    expect(directoryRole.tagName).toBe('P');
    expect(directoryRole.textContent).toBe('Knowledge Assistant');
    unmount();

    render(
      <MemoryRouter initialEntries={['/agents?tab=org-chart']}>
        <Agents />
      </MemoryRouter>
    );

    const treeRoles = screen.getAllByText('Knowledge Assistant');
    expect(treeRoles).toHaveLength(1);
    expect(treeRoles[0].textContent).toBe('Knowledge Assistant');
    const sophiaNode = screen.getByText('Ask Sophia').closest('li');
    expect(sophiaNode?.textContent).toContain('Knowledge Assistant');
  });

  it('renders Quality Analyst under Product Owner and keeps Q&A under Ask Sophia', () => {
    render(
      <MemoryRouter initialEntries={['/agents?tab=org-chart']}>
        <Agents />
      </MemoryRouter>
    );

    const oracleReports = screen.getByText('Oracle').closest('li')?.querySelector(':scope > ul');
    expect(oracleReports?.textContent).toContain('Ask Sophia');
    expect(oracleReports?.textContent).toContain('Product Owner');

    const productOwnerReports = screen
      .getByText('Product Owner')
      .closest('li')
      ?.querySelector(':scope > ul');
    expect(productOwnerReports?.textContent).toContain('Quality Analyst');

    const sophiaReports = screen
      .getByText('Ask Sophia')
      .closest('li')
      ?.querySelector(':scope > ul');
    expect(sophiaReports?.textContent).toContain('Q&A');
    expect(sophiaReports?.textContent).not.toContain('Quality Analyst');
  });

  it('renders the org chart roster through the shared Avatar with photo and initials fallback', () => {
    render(
      <MemoryRouter initialEntries={['/agents?tab=org-chart']}>
        <Agents />
      </MemoryRouter>
    );

    expect(screen.getByRole('img', { name: 'Product Owner avatar' }).getAttribute('src')).toBe(
      '/avatars/product-owner.jpg'
    );
    expect(screen.getByRole('img', { name: 'Oracle avatar' }).getAttribute('src')).toBe(
      '/avatars/oracle.jpg'
    );
    expect(screen.queryByText('PO')).toBeNull();
    expect(screen.queryByText('OR')).toBeNull();
    expect(screen.getByRole('img', { name: 'Ask Sophia avatar' }).getAttribute('src')).toBe(
      '/avatars/sophia.jpg'
    );

    for (const initials of ['QA', 'CA', 'UX', 'BW', 'YT', 'MK']) {
      expect(screen.getByText(initials)).toBeTruthy();
    }
    expect(screen.getAllByText('Q&A').length).toBeGreaterThan(0);
    expect(screen.queryByText('AS')).toBeNull();
  });

  it('renders the directory grid mobile-first with no fixed widths or horizontal scroll', () => {
    const { container } = render(
      <MemoryRouter>
        <Agents />
      </MemoryRouter>
    );

    const grid = container.querySelector('.grid') as HTMLElement | null;
    expect(grid).not.toBeNull();
    expect(grid?.classList.contains('sm:grid-cols-2')).toBe(true);
    expect(grid?.classList.contains('lg:grid-cols-3')).toBe(true);
    expect(Array.from(grid?.classList ?? []).some((cls) => /^grid-cols-[2-9]$/.test(cls))).toBe(
      false
    );
    assertNoFixedWidths(container);
  });

  it('wraps the org chart tree at 375px with full-width cards, break-words and no fixed widths', () => {
    const { container } = render(
      <MemoryRouter initialEntries={['/agents?tab=org-chart']}>
        <Agents />
      </MemoryRouter>
    );

    assertNoFixedWidths(container);

    const productOwnerCard = screen
      .getByText('Product Owner')
      .closest('li')
      ?.querySelector('section');
    expect(productOwnerCard?.className).toContain('max-w-full');

    expect(screen.getByText('Ask Sophia').className).toContain('break-words');
    expect(screen.getByText('Knowledge Assistant').className).toContain('break-words');
    expect(
      screen.getByText('Ask Sophia').closest('li')?.querySelector('.flex-wrap')
    ).not.toBeNull();
  });

  it('renders the shared loading skeleton instead of agent or tool cards', () => {
    render(
      <MemoryRouter>
        <Agents loadState="loading" />
      </MemoryRouter>
    );

    expect(screen.getByRole('status', { name: 'Loading agents' })).toBeTruthy();
    expect(screen.queryByRole('link', { name: /Open (details|tool)/ })).toBeNull();
    expect(screen.queryByText('Open tool')).toBeNull();
  });

  it('renders the empty state instead of a blank page when registry items are empty', () => {
    render(
      <MemoryRouter>
        <Agents registryResponse={{ items: [] }} />
      </MemoryRouter>
    );

    expect(screen.getByRole('status').textContent).toContain('No agents available yet.');
    expect(screen.getByRole('heading', { name: 'Tools' })).toBeTruthy();
  });

  it('renders the shared error alert instead of agent or tool cards', () => {
    render(
      <MemoryRouter>
        <Agents loadState="error" />
      </MemoryRouter>
    );

    expect(screen.getByRole('alert').textContent).toContain('Unable to load the agent registry.');
    expect(screen.queryByRole('link', { name: /Open (details|tool)/ })).toBeNull();
  });

  it('shows an empty registry notice in the directory while keeping tools available', () => {
    render(
      <MemoryRouter>
        <Agents registryAgents={[]} />
      </MemoryRouter>
    );

    expect(screen.getByRole('status').textContent).toContain('No agents available yet.');
    expect(screen.queryByRole('link', { name: detailLinkName('Ask Sophia') })).toBeNull();
    expect(screen.getByRole('heading', { name: 'Tools' })).toBeTruthy();
  });

  it('shows an empty registry notice in the org chart', () => {
    render(
      <MemoryRouter initialEntries={['/agents?tab=org-chart']}>
        <Agents registryAgents={[]} />
      </MemoryRouter>
    );

    expect(screen.getByRole('status').textContent).toContain('No agents registered yet.');
    expect(screen.queryByRole('heading', { name: 'Ask Sophia' })).toBeNull();
    expect(screen.queryByText('Ask Sophia')).toBeNull();
  });

  it('renders the populated org chart and expands a node', async () => {
    render(
      <MemoryRouter initialEntries={['/agents?tab=org-chart']}>
        <Agents registryAgents={AGENTS} />
      </MemoryRouter>
    );

    expect(screen.getByText('Ask Sophia')).toBeTruthy();
    const buttons = screen.getAllByRole('button', { name: /Show details for/ });
    expect(buttons.length).toBeGreaterThan(0);
    fireEvent.click(buttons[0]);
    expect(buttons[0].getAttribute('aria-expanded')).toBe('true');
    expect(await screen.findByRole('heading', { name: 'Skills created' })).toBeTruthy();
  });

  it('unwraps registry response items for populated org chart', () => {
    render(
      <MemoryRouter initialEntries={['/agents?tab=org-chart']}>
        <Agents registryResponse={{ items: AGENTS }} />
      </MemoryRouter>
    );

    expect(screen.getByText('Ask Sophia')).toBeTruthy();
    expect(screen.getAllByRole('button', { name: /Show details for/ }).length).toBeGreaterThan(0);
    expect(screen.queryByText('No agents registered yet.')).toBeNull();
  });

  it('renders empty state for empty items array', () => {
    render(
      <MemoryRouter initialEntries={['/agents?tab=org-chart']}>
        <Agents registryResponse={{ items: [] }} />
      </MemoryRouter>
    );

    expect(screen.getByRole('status').textContent).toContain('No agents registered yet.');
    expect(screen.queryByText('Ask Sophia')).toBeNull();
  });

  it('does not read raw wrapper without items', () => {
    render(
      <MemoryRouter initialEntries={['/agents?tab=org-chart']}>
        <Agents registryResponse={{ agents: AGENTS }} />
      </MemoryRouter>
    );

    expect(screen.getByText('No agents registered yet.')).toBeTruthy();
    expect(screen.queryByText('Ask Sophia')).toBeNull();
  });
});
