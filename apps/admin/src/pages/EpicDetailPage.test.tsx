import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import EpicDetailPage from './EpicDetailPage';
import { BreadcrumbProvider } from '../context/BreadcrumbContext';
import { Breadcrumbs } from '../components/Breadcrumbs';

afterEach(cleanup);

function renderPage(initialPath = '/work/epics/COM-1') {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <BreadcrumbProvider>
        <Routes>
          <Route path="/work/epics/:epicId" element={<EpicDetailPage />} />
        </Routes>
        <Breadcrumbs />
      </BreadcrumbProvider>
    </MemoryRouter>
  );
}

function jsonResponse(body: unknown) {
  return {
    ok: true,
    status: 200,
    json: async () => body,
  };
}

const epic = {
  identifier: 'COM-1',
  title: 'Improvement tracking epic',
  description: 'Build the improvement workflow',
  state: 'In Progress',
  priority: 2,
  labels: ['feature:admin-ui', 'epic'],
  acceptance_criteria:
    'Given X, When Y, Then Z\n- [x] Works on mobile\n- [ ] Works on desktop\n1. Keyboard accessible',
  grooming_started_at: '2026-01-01T12:00:00Z',
  grooming_completed_at: '2026-01-02T12:00:00Z',
  started_at: '2026-01-02T12:00:00Z',
  completed_at: '2026-01-06T12:00:00Z',
  qa_verdict: 'pass',
  qa_findings: 'All acceptance criteria verified',
  qa_evidence: ['https://github.com/vimalmenon/web/pull/1'],
  qa_reviewer: 'quality-analyst',
  qa_reviewed_at: '2026-01-06T12:00:00Z',
};

const child = {
  identifier: 'COM-2',
  title: 'Add list page',
  state: 'Done',
  priority: 2,
  labels: [],
  parent: 'COM-1',
  qa_verdict: 'pass',
};

function mockFetch(backlogItems: unknown[] = [epic, child], auditItems: unknown[] = []) {
  return vi.fn().mockImplementation(async (url: string) => {
    if (url.includes('/po/backlog')) {
      return jsonResponse({ items: backlogItems });
    }
    if (url.includes('/audit')) {
      return jsonResponse({ items: auditItems });
    }
    return jsonResponse({});
  });
}

describe('EpicDetailPage', () => {
  it('renders the page shell with breadcrumb', () => {
    vi.stubGlobal('fetch', vi.fn().mockReturnValue(new Promise(() => {})));
    renderPage();
    expect(screen.getAllByRole('navigation', { name: 'Breadcrumb' })).toHaveLength(1);
  });

  it('renders a single full breadcrumb trail Home / Work / Epics / epic title', async () => {
    vi.stubGlobal('fetch', mockFetch());
    renderPage();

    await screen.findByRole('heading', { name: /Improvement tracking epic/i });
    const navigation = screen.getByRole('navigation', { name: 'Breadcrumb' });
    const items = within(navigation).getAllByRole('listitem');
    expect(items.map((item) => item.textContent)).toEqual([
      'Home',
      'Work',
      'Epics',
      'Improvement tracking epic',
    ]);
    expect(within(navigation).getByRole('link', { name: 'Home' }).getAttribute('href')).toBe('/');
    expect(within(navigation).getByRole('link', { name: 'Work' }).getAttribute('href')).toBe(
      '/work/stories'
    );
    expect(within(navigation).getByRole('link', { name: 'Epics' }).getAttribute('href')).toBe(
      '/work/epics'
    );
    expect(screen.getAllByRole('navigation', { name: 'Breadcrumb' })).toHaveLength(1);
  });

  it('updates the breadcrumb epic title for different epic detail pages', async () => {
    vi.stubGlobal(
      'fetch',
      mockFetch([
        { ...epic, identifier: 'COM-42', title: 'Agent Improvement epic' },
        { ...child, identifier: 'COM-43', parent: 'COM-42' },
      ])
    );
    renderPage('/work/epics/COM-42');

    await screen.findByRole('heading', { name: /Agent Improvement epic/i });
    const navigation = screen.getByRole('navigation', { name: 'Breadcrumb' });
    expect(
      within(navigation)
        .getAllByRole('listitem')
        .map((item) => item.textContent)
    ).toEqual(['Home', 'Work', 'Epics', 'Agent Improvement epic']);
    expect(screen.getAllByRole('navigation', { name: 'Breadcrumb' })).toHaveLength(1);
  });

  it('shows loading state initially', () => {
    vi.stubGlobal('fetch', vi.fn().mockReturnValue(new Promise(() => {})));
    renderPage();
    expect(screen.getByRole('status')).toBeTruthy();
  });

  it('shows error state on fetch failure', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 500,
      })
    );
    renderPage();
    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Retry' })).toBeTruthy();
  });

  it('renders hero section with large title and metadata badges', async () => {
    vi.stubGlobal('fetch', mockFetch());
    renderPage();

    const heading = await screen.findByRole('heading', { name: /Improvement tracking epic/i });
    expect(heading.className).toContain('text-3xl');

    const hero = heading.closest('section');
    expect(hero).toBeTruthy();
    expect(within(hero as HTMLElement).getByText('In Progress')).toBeTruthy();
    expect(within(hero as HTMLElement).getByText('Priority: High')).toBeTruthy();
    expect(within(hero as HTMLElement).getByText('COM-1')).toBeTruthy();
    expect(within(hero as HTMLElement).getByText('feature:admin-ui')).toBeTruthy();
    expect(within(hero as HTMLElement).getByText('epic')).toBeTruthy();
  });

  it('renders description and acceptance criteria in tabs with a checklist', async () => {
    vi.stubGlobal('fetch', mockFetch());
    renderPage();

    // Description tab is active by default
    const descriptionTab = await screen.findByRole('tab', { name: 'Description' });
    const acceptanceTab = screen.getByRole('tab', { name: 'Acceptance Criteria' });
    expect(descriptionTab.getAttribute('aria-selected')).toBe('true');
    expect(acceptanceTab.getAttribute('aria-selected')).toBe('false');
    expect(screen.getByText('Build the improvement workflow')).toBeTruthy();
    expect(screen.queryByText('Works on mobile')).toBeNull();

    // Switch to Acceptance Criteria tab and verify checklist
    fireEvent.click(acceptanceTab);
    expect(acceptanceTab.getAttribute('aria-selected')).toBe('true');
    expect(screen.queryByText('Build the improvement workflow')).toBeNull();

    const panel = screen.getByRole('tabpanel', { name: 'Acceptance Criteria' });
    const items = within(panel).getAllByRole('listitem');
    expect(items).toHaveLength(4);
    expect(within(items[0]).getByText('Given X, When Y, Then Z')).toBeTruthy();
    expect(within(items[1]).getByText('Works on mobile')).toBeTruthy();
    expect(within(items[2]).getByText('Works on desktop')).toBeTruthy();
    expect(within(items[3]).getByText('Keyboard accessible')).toBeTruthy();

    expect(items[0].querySelector('svg')?.getAttribute('class')).toContain('text-success');
    expect(items[1].querySelector('svg')?.getAttribute('class')).toContain('text-success');
    expect(items[2].querySelector('svg')?.getAttribute('class')).toContain('text-muted-foreground');
  });

  it('defaults to acceptance tab when only acceptance criteria exist', async () => {
    const acceptanceOnlyEpic = {
      identifier: 'COM-1',
      title: 'Acceptance only epic',
      state: 'Backlog',
      priority: 3,
      labels: [],
      acceptance_criteria: '- [ ] First criterion',
    };
    vi.stubGlobal('fetch', mockFetch([acceptanceOnlyEpic]));
    renderPage();

    const acceptanceTab = await screen.findByRole('tab', { name: 'Acceptance Criteria' });
    expect(acceptanceTab.getAttribute('aria-selected')).toBe('true');
    expect(screen.getByText('First criterion')).toBeTruthy();
  });

  it('renders comprehensive epic details including labels, timeline, QA and children', async () => {
    vi.stubGlobal('fetch', mockFetch());
    renderPage();

    expect(await screen.findByRole('heading', { name: /Improvement tracking epic/i })).toBeTruthy();
    expect(screen.getByText('feature:admin-ui')).toBeTruthy();
    expect(screen.getByText('epic')).toBeTruthy();
    expect(screen.getByText('Build the improvement workflow')).toBeTruthy();

    // Timeline: dates and total duration
    expect(screen.getByText('Timeline')).toBeTruthy();
    expect(screen.getAllByText(/Jan 1, 2026/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Jan 2, 2026/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Jan 6, 2026/).length).toBeGreaterThan(0);
    expect(screen.getByText('5 days')).toBeTruthy();

    // QA review section
    expect(screen.getByText('QA Review')).toBeTruthy();
    expect(screen.getByText('PASS')).toBeTruthy();
    expect(screen.getByText('All acceptance criteria verified')).toBeTruthy();
    expect(screen.getByText('quality-analyst')).toBeTruthy();
    expect(screen.getByRole('link', { name: /pull\/1/ })).toBeTruthy();

    // Child stories with state and QA badge
    expect(screen.getByText('Child Stories')).toBeTruthy();
    expect(screen.getByText('Add list page')).toBeTruthy();
    expect(screen.getByText('QA: pass')).toBeTruthy();
  });

  it('renders activity log from audit entries', async () => {
    const audit = [
      {
        id: 'audit-1',
        story_id: 'COM-1',
        field: 'state',
        old_value: 'Backlog',
        new_value: 'In Progress',
        actor: 'elara',
        source: 'qa',
        created_at: '2026-01-02T12:00:00Z',
      },
    ];
    vi.stubGlobal('fetch', mockFetch([epic, child], audit));
    renderPage();

    expect(await screen.findByText('Activity Log')).toBeTruthy();
    expect(screen.getByText(/state: Backlog → In Progress/)).toBeTruthy();
    expect(screen.getByText(/by elara/)).toBeTruthy();
  });

  it('shows epic not found state when epic is missing from backlog', async () => {
    vi.stubGlobal('fetch', mockFetch([child]));
    renderPage();

    await waitFor(() => {
      expect(screen.getByText('Epic not found')).toBeTruthy();
    });
  });

  it('renders Go Back action in not-found state and navigates to epics list', async () => {
    vi.stubGlobal('fetch', mockFetch([child]));
    renderPage();

    const notFound = await screen.findByText('Epic not found');
    expect(notFound).toBeTruthy();

    const goBackLink = await screen.findByText('Go Back');
    expect(goBackLink).toBeTruthy();
    expect(goBackLink.closest('a')?.getAttribute('href')).toBe('/work/epics');
  });

  it('handles epic without optional timeline or QA fields', async () => {
    const minimalEpic = {
      identifier: 'COM-1',
      title: 'Minimal epic',
      state: 'Backlog',
      priority: 3,
      labels: [],
    };
    vi.stubGlobal('fetch', mockFetch([minimalEpic]));
    renderPage();

    expect(await screen.findByRole('heading', { name: /Minimal epic/i })).toBeTruthy();
    expect(screen.getByText('No child stories yet')).toBeTruthy();
    expect(screen.queryByText('Timeline')).toBeNull();
    expect(screen.queryByText('QA Review')).toBeNull();
    expect(screen.queryByRole('tablist')).toBeNull();
  });

  it('navigates to story detail when clicking a child story', async () => {
    vi.stubGlobal('fetch', mockFetch());
    renderPage();

    const storyLink = await screen.findByRole('link', { name: /Add list page/i });
    expect(storyLink).toBeTruthy();
    expect(storyLink.getAttribute('href')).toBe('/work/epics/COM-1/stories/COM-2');
  });

  it('announces the loading state politely with aria-live and aria-busy', () => {
    vi.stubGlobal('fetch', vi.fn().mockReturnValue(new Promise(() => {})));
    renderPage();

    const status = screen.getByRole('status');
    expect(status.getAttribute('aria-live')).toBe('polite');
    expect(status.getAttribute('aria-atomic')).toBe('true');
    expect(status.getAttribute('aria-busy')).toBe('true');
    expect(status.textContent).toContain('Loading epic...');
  });

  it('announces load errors assertively', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 500,
      })
    );
    renderPage();

    const alert = await screen.findByRole('alert');
    expect(alert.getAttribute('aria-live')).toBe('assertive');
    expect(alert.getAttribute('aria-atomic')).toBe('true');
    expect(alert.textContent).toContain('Failed to fetch backlog: 500');
  });

  it('announces loaded content with child story counts', async () => {
    vi.stubGlobal('fetch', mockFetch([epic, child]));
    renderPage();

    const announcement = await screen.findByTestId('epic-loaded-announcement');
    expect(announcement.getAttribute('aria-live')).toBe('polite');
    expect(announcement.getAttribute('aria-atomic')).toBe('true');
    expect(announcement.textContent).toBe(
      'Epic loaded: Improvement tracking epic. 1 child story found.'
    );
  });

  it('announces an epic-not-found state assertively', async () => {
    vi.stubGlobal('fetch', mockFetch([child]));
    renderPage();

    const notFound = await screen.findByText('Epic not found');
    const card = notFound.closest('[role="alert"]');
    expect(card).toBeTruthy();
    expect(card?.getAttribute('aria-live')).toBe('assertive');
    expect(card?.getAttribute('aria-atomic')).toBe('true');
  });

  it('shows description preview for child stories', async () => {
    const storyWithDescription = {
      ...child,
      description:
        'This is a longer description that should be truncated to two lines in the preview',
    };
    vi.stubGlobal('fetch', mockFetch([epic, storyWithDescription]));
    renderPage();

    await screen.findByRole('heading', { name: /Improvement tracking epic/i });
    const descriptionPreview = screen.getByText(/This is a longer description/i);
    expect(descriptionPreview).toBeTruthy();
    expect(descriptionPreview.className).toContain('line-clamp-2');
  });

  it('shows sorting controls when child stories exist', async () => {
    vi.stubGlobal('fetch', mockFetch());
    renderPage();

    await screen.findByRole('heading', { name: /Improvement tracking epic/i });
    const sortSelect = screen.getByRole('combobox', { name: /Sort stories by/i });
    expect(sortSelect).toBeTruthy();
    // Initial state is ascending, so button label says "Sort descending" (what it will do when clicked)
    expect(screen.getByRole('button', { name: /Sort descending/i })).toBeTruthy();
  });

  it('sorts child stories by selected field', async () => {
    const stories = [
      {
        identifier: 'COM-2',
        title: 'Zebra story',
        state: 'Done',
        priority: 3,
        labels: [],
        parent: 'COM-1',
        description: 'Last alphabetically',
      },
      {
        identifier: 'COM-3',
        title: 'Alpha story',
        state: 'Backlog',
        priority: 1,
        labels: [],
        parent: 'COM-1',
        description: 'First alphabetically',
      },
    ];
    vi.stubGlobal('fetch', mockFetch([epic, ...stories]));
    renderPage();

    await screen.findByRole('heading', { name: /Improvement tracking epic/i });

    // Get the child stories list
    const childStoriesSection = screen.getByRole('list', { name: /Child Stories/i });
    const storyLinks = within(childStoriesSection).getAllByRole('link');

    // Default sort is by priority ascending, so COM-3 (priority 1) should come first
    expect(storyLinks[0].textContent).toContain('Alpha story');
    expect(storyLinks[1].textContent).toContain('Zebra story');
  });

  it('toggles sort direction', async () => {
    vi.stubGlobal('fetch', mockFetch());
    renderPage();

    await screen.findByRole('heading', { name: /Improvement tracking epic/i });
    // Initial state is ascending, so button label says "Sort descending" (what it will do when clicked)
    const sortButton = screen.getByRole('button', { name: /Sort descending/i });
    expect(sortButton).toBeTruthy();
    expect(sortButton.textContent).toBe('↑');

    fireEvent.click(sortButton);

    await waitFor(() => {
      // After clicking, state is descending, so button label says "Sort ascending"
      const ascendingButton = screen.getByRole('button', { name: /Sort ascending/i });
      expect(ascendingButton).toBeTruthy();
      expect(ascendingButton.textContent).toBe('↓');
    });
  });

  it('shows chevron icon on child story links', async () => {
    vi.stubGlobal('fetch', mockFetch());
    renderPage();

    await screen.findByRole('heading', { name: /Improvement tracking epic/i });
    const storyLink = screen.getByRole('link', { name: /Add list page/i });
    const chevron = storyLink.querySelector('svg');
    expect(chevron).toBeTruthy();
    expect(chevron?.getAttribute('class')).toContain('lucide-chevron-right');
  });

  it('renders a sticky header with epic context and a 44px back target', async () => {
    vi.stubGlobal('fetch', mockFetch());
    renderPage();

    await screen.findByRole('heading', { name: /Improvement tracking epic/i });
    const header = screen.getByTestId('epic-sticky-header');
    expect(header.tagName).toBe('DIV');
    expect(header.className).toContain('sticky');
    expect(header.className).toContain('top-14');
    expect(header.className).toContain('z-20');
    expect(within(header).getByText('Improvement tracking epic')).toBeTruthy();

    const backLink = within(header).getByRole('link', { name: 'Back to Epics' });
    expect(backLink.getAttribute('href')).toBe('/work/epics');
    expect(backLink.className).toContain('min-h-11');
    expect(backLink.className).toContain('min-w-11');
    expect(backLink.className).toContain('w-11');
    expect(backLink.className).toContain('h-11');
  });

  it('uses a compact badge layout on small screens', async () => {
    const labeledEpic = {
      ...epic,
      labels: ['feature:admin-ui', 'epic', 'priority:high', 'area:mobile'],
    };
    vi.stubGlobal('fetch', mockFetch([labeledEpic, child]));
    renderPage();

    await screen.findByRole('heading', { name: /Improvement tracking epic/i });
    const first = screen.getByText('feature:admin-ui');
    const second = screen.getByText('epic');
    const third = screen.getByText('priority:high');
    const fourth = screen.getByText('area:mobile');
    const more = screen.getByText('+2');

    expect(first.className).toContain('max-sm:px-1.5');
    expect(second.className).toContain('max-sm:px-1.5');
    expect(third.className).toContain('hidden');
    expect(third.className).toContain('sm:inline-flex');
    expect(fourth.className).toContain('hidden');
    expect(more.className).toContain('sm:hidden');
  });

  it('shows an optimized mobile loading spinner with reduced-motion support', () => {
    vi.stubGlobal('fetch', vi.fn().mockReturnValue(new Promise(() => {})));
    renderPage();

    const spinner = screen.getByTestId('epic-mobile-loading-spinner');
    expect(spinner.className).toContain('sm:hidden');
    expect(spinner.className).toContain('min-h-32');
    const icon = spinner.querySelector('svg');
    expect(icon?.getAttribute('class')).toContain('animate-spin');
    expect(icon?.getAttribute('class')).toContain('motion-reduce:animate-none');

    const status = screen.getByRole('status');
    expect(status.getAttribute('aria-busy')).toBe('true');
    expect(status.textContent).toContain('Loading epic...');
  });

  it('keeps touch targets at least 44px on interactive controls', async () => {
    vi.stubGlobal('fetch', mockFetch());
    renderPage();

    await screen.findByRole('heading', { name: /Improvement tracking epic/i });
    const backLink = screen.getByRole('link', { name: 'Back to Epics' });
    const sortSelect = screen.getByRole('combobox', { name: 'Sort stories by' });
    const sortButton = screen.getByRole('button', { name: /Sort descending/i });
    const storyLink = screen.getByRole('link', { name: /Add list page/i });
    const evidenceLink = screen.getByRole('link', { name: /pull\/1/ });

    expect(backLink.className).toContain('min-h-11');
    expect(backLink.className).toContain('min-w-11');
    expect(sortSelect.className).toContain('min-h-11');
    expect(sortButton.className).toContain('min-h-11');
    expect(sortButton.className).toContain('min-w-11');
    expect(storyLink.className).toContain('min-h-11');
    expect(evidenceLink.className).toContain('min-h-11');
  });

  it('renders collapsible Timeline, QA and Activity sections for touch devices', async () => {
    const audit = [
      {
        id: 'audit-1',
        story_id: 'COM-1',
        field: 'state',
        old_value: 'Backlog',
        new_value: 'In Progress',
        actor: 'elara',
        source: 'qa',
        created_at: '2026-01-02T12:00:00Z',
      },
    ];
    vi.stubGlobal('fetch', mockFetch([epic, child], audit));
    const { container } = renderPage();

    await screen.findByText('Activity Log');
    const details = container.querySelectorAll('details');
    expect(details.length).toBeGreaterThanOrEqual(3);
    for (const section of details) {
      expect(section.hasAttribute('open')).toBe(true);
      const summary = section.querySelector('summary');
      expect(summary).toBeTruthy();
      expect(summary?.className).toContain('min-h-11');
      expect(summary?.className).toContain('cursor-pointer');
    }
    expect(screen.getByText('Timeline')).toBeTruthy();
    expect(screen.getByText('QA Review')).toBeTruthy();
    expect(screen.getByText('Activity Log')).toBeTruthy();
  });

  it.each([375, 768, 1024])('reflows cleanly at %ipx without fixed widths', async (width) => {
    Object.defineProperty(window, 'innerWidth', {
      writable: true,
      configurable: true,
      value: width,
    });
    vi.stubGlobal('fetch', mockFetch());
    const { container } = renderPage();

    await screen.findByRole('heading', { name: /Improvement tracking epic/i });
    const root = container.firstElementChild as HTMLElement;
    expect(root.className).toContain('min-w-0');
    expect(root.className).toContain('w-full');
    expect(root.className).toContain('max-w-full');

    const header = screen.getByTestId('epic-sticky-header');
    expect(header.className).toContain('sticky');

    const timelineGrid = container.querySelector('.grid');
    expect(timelineGrid?.className).toContain('grid-cols-1');
    expect(timelineGrid?.className).toContain('sm:grid-cols-2');
    expect(timelineGrid?.className).toContain('lg:grid-cols-4');

    const markup = container.innerHTML;
    expect(markup).not.toMatch(/w-\[\d+px\]/);
    expect(markup).not.toMatch(/overflow-x-scroll/);
  });
});
