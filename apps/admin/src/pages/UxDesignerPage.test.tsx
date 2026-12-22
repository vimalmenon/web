import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getAgentLessonPrecedence, type AgentLesson } from '../lib/agentSelfImprovement';
import {
  getUxCoverage,
  listUxSuggestionsForProfile,
  type UxCoverageResponse,
  type UxSuggestion,
} from '../lib/helios';
import { usePageProfile, type PageProfileScope } from '../lib/profileScope';
import UxDesignerPage from './UxDesignerPage';

vi.mock('../lib/helios', () => ({
  getUxCoverage: vi.fn(),
  listUxSuggestionsForProfile: vi.fn(),
}));
vi.mock('../lib/agentSelfImprovement', () => ({
  getAgentLessonPrecedence: vi.fn(),
}));
vi.mock('../lib/profileScope', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../lib/profileScope')>();
  return { ...actual, usePageProfile: vi.fn() };
});

const loadCoverage = vi.mocked(getUxCoverage);
const loadSuggestions = vi.mocked(listUxSuggestionsForProfile);
const loadLessons = vi.mocked(getAgentLessonPrecedence);
const pageProfile = vi.mocked(usePageProfile);
const admin: PageProfileScope = {
  profile: 'admin',
  label: 'Admin',
  loading: false,
  error: null,
  notice: null,
  profiles: [],
};
const emptyCoverage: UxCoverageResponse = {
  profile: 'admin',
  viewports: [],
  viewport_names: [],
  screens: [],
  total_screens: 0,
  total_viewports: 0,
  total_cells: 0,
  captured_cells: 0,
  missing_cells: 0,
  coverage_pct: 0,
};
const coverage: UxCoverageResponse = {
  ...emptyCoverage,
  viewports: [
    { name: 'mobile', width: 375, height: 812 },
    { name: 'desktop', width: 1440, height: 900 },
  ],
  viewport_names: ['mobile', 'tablet', 'desktop'],
  screens: [
    {
      screen: 'Dashboard',
      source_url: 'https://example.com/dashboard',
      viewports: { mobile: true, tablet: false },
    },
    { screen: '', screen_id: 'settings', viewports: { desktop: true } },
  ],
  total_screens: 2,
  total_viewports: 3,
  total_cells: 6,
  captured_cells: 2,
  missing_cells: 4,
  coverage_pct: 33.3,
};

const openSuggestion: UxSuggestion = {
  id: 'open',
  status: 'open',
  title: 'Wrap the page header',
  description: 'The title overflows on narrow screens.',
  screen: 'Dashboard',
  viewport: 'mobile',
  severity: 'high',
  evidence_screenshot_ids: ['shot-1', 'shot-2'],
  priority: 1,
  source: 'argus',
  created_at: '2026-12-21T00:00:00Z',
};

const profileLesson: AgentLesson = {
  id: 'profile-lesson',
  agent_id: 'ux-designer',
  text: 'Allow long labels to wrap.',
  source_outcome_id: 'outcome-1',
  evidence: 'Long label covered the action.',
  provenance: { screenshot: 'shot-1', reviewer: 'Sam' },
  created_at: '2026-12-21T00:00:00Z',
  hit_count: 5,
  status: 'active',
  retired_at: null,
  scope: 'profile',
  scope_id: 'completeautomate',
  profile_id: 'completeautomate',
  evidence_count: 2,
  version: 3,
  updated_at: '2026-12-22T00:00:00Z',
  approvals: [],
  history: [],
};

beforeEach(() => {
  vi.clearAllMocks();
  pageProfile.mockReturnValue(admin);
  loadCoverage.mockResolvedValue(emptyCoverage);
  loadSuggestions.mockResolvedValue([]);
  loadLessons.mockResolvedValue({
    agent_id: 'ux-designer',
    precedence: [],
    groups: [],
    items: [],
  });
});

afterEach(cleanup);

describe('UxDesignerPage', () => {
  it('shows all section headings and accessible loading states before any data resolves', () => {
    loadCoverage.mockReturnValue(new Promise(() => {}));
    loadSuggestions.mockReturnValue(new Promise(() => {}));
    loadLessons.mockReturnValue(new Promise(() => {}));
    render(<UxDesignerPage />);

    expect(screen.getByRole('heading', { level: 1, name: 'UX Designer' })).toBeTruthy();
    for (const [heading, label] of [
      ['Coverage grid', 'Loading coverage'],
      ['Suggestions', 'Loading suggestions'],
      ['Lessons', 'Loading lessons'],
    ]) {
      const section = within(screen.getByRole('region', { name: heading }));
      expect(section.getByRole('heading', { level: 2, name: heading })).toBeTruthy();
      expect(section.getByRole('status', { name: label }).getAttribute('aria-busy')).toBe('true');
    }
    expect(screen.getByRole('button', { name: 'Refresh' })).toBeInstanceOf(HTMLButtonElement);
    expect(screen.getByRole('link', { name: 'Screenshot library' }).getAttribute('href')).toBe(
      '/screenshots'
    );
  });

  it('renders viewport headers and labels a missing viewport key as Missing', async () => {
    loadCoverage.mockResolvedValue(coverage);
    render(<UxDesignerPage />);

    const table = within(await screen.findByRole('table', { name: 'Coverage grid for Admin' }));
    expect(
      screen.getByText('Captured 2 of 6 cells (33.3% coverage) across 2 screens and 3 viewports.')
    ).toBeTruthy();
    expect(table.getAllByRole('columnheader').map((header) => header.textContent)).toEqual([
      'Screen',
      'mobile375×812',
      'tablet',
      'desktop1440×900',
    ]);
    const row = within(table.getByRole('row', { name: /Dashboard/ }));
    const screenName = row.getByRole('rowheader', { name: /Dashboard/ });
    expect(within(screenName).getByText('https://example.com/dashboard')).toBeTruthy();
    expect(row.getAllByRole('cell').map((cell) => cell.textContent)).toEqual([
      'Captured',
      'Missing',
      'Missing',
    ]);
    expect(table.getByRole('rowheader', { name: 'settings' })).toBeTruthy();
  });

  it('describes empty results separately', async () => {
    render(<UxDesignerPage />);

    expect(await screen.findByText('No screens captured for this profile yet.')).toBeTruthy();
    expect(await screen.findByText('No suggestions for this profile yet.')).toBeTruthy();
    expect(await screen.findByText('No lessons recorded for the UX Designer yet.')).toBeTruthy();
  });

  it('orders and filters suggestions, showing evidence and persisted outcomes', async () => {
    const acceptedAt = '2026-12-22T09:00:00Z';
    loadSuggestions.mockResolvedValue([
      {
        ...openSuggestion,
        id: 'dismissed',
        status: 'dismissed',
        title: 'Resize the menu',
        screen: '  ',
        viewport: ' ',
        evidence_screenshot_ids: [],
        dismissed_by: 'Jo',
        reason: 'Already fixed',
      },
      openSuggestion,
      {
        ...openSuggestion,
        id: 'accepted',
        status: 'accepted',
        title: 'Label the back button',
        screen: 'Settings',
        severity: 'medium',
        evidence_screenshot_ids: ['shot-3'],
        accepted_by: 'Sam',
        accepted_at: acceptedAt,
        created_identifier: 'COM-10234',
      },
      { ...openSuggestion, id: 'open-2', title: 'Improve contrast', severity: 'low' },
    ]);
    render(<UxDesignerPage />);

    const section = within(screen.getByRole('region', { name: 'Suggestions' }));
    const tabList = within(await section.findByRole('tablist', { name: 'Suggestion status' }));
    const titles = () => section.getAllByRole('heading', { level: 3 }).map((h) => h.textContent);
    expect(tabList.getByRole('tab', { name: 'All (4)' }).getAttribute('aria-selected')).toBe(
      'true'
    );
    expect(titles()).toEqual([
      'Wrap the page header',
      'Improve contrast',
      'Label the back button',
      'Resize the menu',
    ]);
    const [open, , accepted, dismissed] = section
      .getAllByRole('listitem')
      .map((item) => within(item));
    for (const text of [
      'Open',
      'Severity: high',
      'Screen: Dashboard',
      'Viewport: mobile',
      'Profile: admin',
      'shot-1',
      'shot-2',
    ]) {
      expect(open.getByText(text)).toBeTruthy();
    }
    for (const text of ['Accepted', 'Screen: Settings', 'shot-3', acceptedAt, /Accepted by Sam/]) {
      expect(accepted.getByText(text)).toBeTruthy();
    }
    const story = accepted.getByRole('link', { name: 'Created story COM-10234' });
    expect(story.getAttribute('href')).toBe('/stories/COM-10234');
    story.focus();
    expect(document.activeElement).toBe(story);
    for (const text of [
      'Dismissed',
      'Dismissed by Jo',
      'Dismissal reason: Already fixed',
      'Screen: Not specified',
      'Viewport: Not specified',
      'Evidence screenshots: none',
    ]) {
      expect(dismissed.getByText(text)).toBeTruthy();
    }

    fireEvent.keyDown(tabList.getByRole('tab', { name: 'All (4)' }), { key: 'ArrowRight' });
    expect(titles()).toEqual(['Wrap the page header', 'Improve contrast']);
    fireEvent.click(tabList.getByRole('tab', { name: 'Accepted (1)' }));
    expect(titles()).toEqual(['Label the back button']);
    fireEvent.click(tabList.getByRole('tab', { name: 'Dismissed (1)' }));
    expect(titles()).toEqual(['Resize the menu']);
  });

  it('renders profile, role and shared lessons in precedence order, including retired history', async () => {
    pageProfile.mockReturnValue({
      ...admin,
      profile: 'completeautomate',
      label: 'CompleteAutomate',
    });
    const roleLesson: AgentLesson = {
      ...profileLesson,
      id: 'role-lesson',
      text: 'Keep the old menu lesson for reference.',
      scope: 'role',
      scope_id: 'ux-designer',
      status: 'retired',
      source_outcome_id: '',
      provenance: { source_outcome_id: 'outcome-2' },
    };
    const sharedLesson: AgentLesson = {
      ...profileLesson,
      id: 'shared-lesson',
      text: 'Use text to communicate status.',
      scope: 'shared',
      scope_id: '',
    };
    loadLessons.mockResolvedValue({
      agent_id: 'ux-designer',
      precedence: ['profile', 'role', 'shared'],
      groups: [
        { scope: 'profile', scope_id: 'completeautomate', rank: 1, items: [profileLesson] },
        { scope: 'role', scope_id: 'ux-designer', rank: 2, items: [roleLesson] },
        { scope: 'shared', scope_id: '', rank: 3, items: [sharedLesson] },
      ],
      items: [profileLesson, roleLesson, sharedLesson],
    });
    render(<UxDesignerPage />);

    const section = within(screen.getByRole('region', { name: 'Lessons' }));
    const headings = await section.findAllByRole('heading', { level: 3 });
    expect(headings.map((heading) => heading.textContent)).toEqual([
      'Profile lessons (completeautomate)',
      'Role lessons (ux-designer)',
      'Shared lessons',
    ]);
    const [profile, role, shared] = section.getAllByRole('listitem').map((item) => within(item));
    for (const text of [
      profileLesson.text,
      'Scope: profile (completeautomate)',
      'Active',
      'Version 3',
      'Evidence count: 2',
      'Uses: 5',
      'Provenance: outcome-1',
      profileLesson.evidence,
      'screenshot=shot-1',
      'reviewer=Sam',
    ]) {
      expect(profile.getByText(text)).toBeTruthy();
    }
    for (const text of [
      roleLesson.text,
      'Scope: role (ux-designer)',
      'Retired',
      'Provenance: outcome-2',
    ]) {
      expect(role.getByText(text)).toBeTruthy();
    }
    expect(shared.getByText('Scope: shared')).toBeTruthy();
  });

  it.each([
    ['Coverage grid', loadCoverage, 'No screens captured for this profile yet.'],
    ['Suggestions', loadSuggestions, 'No suggestions for this profile yet.'],
    ['Lessons', loadLessons, 'No lessons recorded for the UX Designer yet.'],
  ] as const)('retries only %s after an error', async (heading, request, emptyText) => {
    request.mockRejectedValueOnce(new Error('Network error'));
    render(<UxDesignerPage />);

    const section = within(screen.getByRole('region', { name: heading }));
    const alert = await section.findByRole('alert');
    expect(within(alert).getByText('Network error')).toBeTruthy();
    const retry = within(alert).getByRole('button', { name: 'Retry' });
    expect(retry).toBeInstanceOf(HTMLButtonElement);
    fireEvent.click(retry);

    expect(await section.findByText(emptyText)).toBeTruthy();
    expect(section.queryByRole('alert')).toBeNull();
    for (const loader of [loadCoverage, loadSuggestions, loadLessons]) {
      expect(loader).toHaveBeenCalledTimes(loader === request ? 2 : 1);
    }
  });

  it('clears previous profile content and ignores an old response when switching profiles', async () => {
    let resolveAdminCoverage: (value: UxCoverageResponse) => void = () => {};
    loadCoverage.mockReturnValueOnce(
      new Promise((resolve) => {
        resolveAdminCoverage = resolve;
      })
    );
    loadSuggestions.mockResolvedValueOnce([openSuggestion]);
    const { rerender } = render(<UxDesignerPage />);

    expect(await screen.findByText(openSuggestion.title)).toBeTruthy();
    expect(loadCoverage).toHaveBeenCalledWith('admin');
    expect(loadSuggestions).toHaveBeenCalledWith('admin', 'all');
    expect(loadLessons).toHaveBeenCalledWith('ux-designer', 'admin');

    pageProfile.mockReturnValue({
      ...admin,
      profile: 'completeautomate',
      label: 'CompleteAutomate',
    });
    loadCoverage.mockResolvedValue({ ...coverage, profile: 'completeautomate' });
    loadSuggestions.mockResolvedValue([{ ...openSuggestion, title: 'New profile suggestion' }]);
    rerender(<UxDesignerPage />);

    expect(loadCoverage).toHaveBeenLastCalledWith('completeautomate');
    expect(loadSuggestions).toHaveBeenLastCalledWith('completeautomate', 'all');
    expect(loadLessons).toHaveBeenLastCalledWith('ux-designer', 'completeautomate');
    expect(screen.queryByText(openSuggestion.title)).toBeNull();
    expect(await screen.findByText('New profile suggestion')).toBeTruthy();
    expect(screen.getByText('Profile: completeautomate')).toBeTruthy();
    await act(async () => resolveAdminCoverage(emptyCoverage));
    expect(screen.getByRole('table', { name: 'Coverage grid for CompleteAutomate' })).toBeTruthy();
  });

  it('refreshes all three sections for the active profile', async () => {
    render(<UxDesignerPage />);
    await screen.findByText('No suggestions for this profile yet.');
    loadSuggestions.mockResolvedValue([openSuggestion]);
    fireEvent.click(screen.getByRole('button', { name: 'Refresh' }));

    expect(await screen.findByText(openSuggestion.title)).toBeTruthy();
    for (const loader of [loadCoverage, loadSuggestions, loadLessons]) {
      expect(loader).toHaveBeenCalledTimes(2);
    }
  });
});
