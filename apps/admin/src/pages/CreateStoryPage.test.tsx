import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import CreateStoryPage from './CreateStoryPage';
import { chooseSelectOption } from '../test/select';
import {
  createStory,
  createStoryFromInput,
  decideNextStory,
  getAllStorySpecs,
  getBacklog,
  getFocus,
  getPoDigest,
  getReadiness,
  getStoryTemplateAnalytics,
  getStoryTemplates,
  getStoryTemplateVersions,
  recordStoryTemplateEdits,
  setFocus,
  suggestFocus,
  suggestImprovements,
  suggestNext,
  suggestStory,
} from '../lib/helios';
import { ProductOwnerDataProvider } from '../context/ProductOwnerDataContext';
import { getFeatures } from '../lib/features';
import { listFocusAreas } from '../lib/oracle';
import { lintStoryDraft } from '../lib/storyLinter';
import type { StoryLintResult } from '../lib/storyLinter';
import { buildRedirectRoutes } from '../routes/redirects';

const sharedProfile = vi.hoisted(() => ({ current: null as null | { activeProfile: string } }));
vi.mock('../lib/activeProfile', () => ({
  useOptionalActiveProfile: () => sharedProfile.current,
}));

vi.mock('../lib/helios', () => ({
  checkDuplicateStories: vi.fn().mockResolvedValue([]),
  createStory: vi.fn(),
  createStoryFromInput: vi.fn(),
  decide: vi.fn(),
  decideNextStory: vi.fn(),
  formatDate: vi.fn(),
  getAllStorySpecs: vi.fn(),
  getBacklog: vi.fn(),
  getFocus: vi.fn(),
  getPoDigest: vi.fn(),
  getReadiness: vi.fn(),
  getStoryTemplateAnalytics: vi.fn(),
  getStoryTemplates: vi.fn(),
  getStoryTemplateVersions: vi.fn(),
  recordStoryTemplateEdits: vi.fn(),
  setFocus: vi.fn(),
  suggestFocus: vi.fn(),
  suggestImprovements: vi.fn(),
  suggestNext: vi.fn(),
  suggestStory: vi.fn(),
}));

vi.mock('../lib/storyLinter', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../lib/storyLinter')>()),
  lintStoryDraft: vi.fn(),
}));

vi.mock('../lib/storyFeatures', () => ({
  useStoryFeatures: () => ({
    features: {},
    loading: false,
    error: false,
    featureFor: () => null,
  }),
}));

vi.mock('../lib/oracle', () => ({
  listFocusAreas: vi.fn(),
  addFocusArea: vi.fn(),
  activateFocusArea: vi.fn(),
  deleteFocusArea: vi.fn(),
  clearActiveFocus: vi.fn(),
}));

vi.mock('../lib/features', () => ({
  getFeatures: vi.fn(),
}));

const emptySuggestion = {
  recommendation: '',
  backlog: [],
  focus_mapped: true,
};

const successSuggestion = {
  recommendation: 'Build X',
  backlog: [],
  focus_mapped: true,
};

const rankedSuggestion = {
  ...successSuggestion,
  backlog: [{ identifier: 'COM-1', title: 'First story', priority: 3, epic: null }],
};

const defaultTemplate = {
  id: 'default',
  name: 'Product management story template',
  description: '',
  content: '## 1. Context',
  version: 1,
  version_id: 'default@v1',
  history: [],
  created_at: null,
  updated_at: null,
  created_by: 'system',
};

const templateUsage = {
  id: 'default',
  uses: 4,
  field_edit_counts: { description: 2, title: 1 },
  total_field_edits: 3,
  last_used_at: null,
  last_edited_at: null,
};

beforeAll(() => {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation((q) => ({
      matches: false,
      media: q,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
});

afterEach(cleanup);

beforeEach(() => {
  sharedProfile.current = null;
  vi.clearAllMocks();
  vi.mocked(getFocus).mockResolvedValue(null);
  vi.mocked(getBacklog).mockResolvedValue([]);
  vi.mocked(getAllStorySpecs).mockResolvedValue([]);
  vi.mocked(getReadiness).mockResolvedValue({
    stories: [],
    summary: { total: 0, ready: 0, needs_work: 0 },
  });
  vi.mocked(getStoryTemplates).mockResolvedValue({ items: [defaultTemplate], total: 1 });
  vi.mocked(getStoryTemplateAnalytics).mockResolvedValue({
    items: [
      {
        ...defaultTemplate,
        ...templateUsage,
        most_edited_fields: [
          { field: 'description', count: 2 },
          { field: 'title', count: 1 },
        ],
      },
    ],
    total: 1,
    totals: { templates: 1, uses: 4, total_field_edits: 3 },
  });
  vi.mocked(getStoryTemplateVersions).mockResolvedValue({
    template_id: 'default',
    current_version: 1,
    current_version_id: 'default@v1',
    items: [{ ...defaultTemplate, is_current: true }],
  });
  vi.mocked(recordStoryTemplateEdits).mockResolvedValue(templateUsage);
  vi.mocked(lintStoryDraft).mockReturnValue(conformantResult);
  vi.mocked(listFocusAreas).mockResolvedValue({
    focuses: ['Feature A'],
    active: 'Feature A',
    features: {},
  });
  vi.mocked(getFeatures).mockResolvedValue([]);
});

const conformantResult: StoryLintResult = {
  sections: [
    'Context',
    'Acceptance Criteria',
    'Test Plan',
    'Definition of Done',
    'Dependencies',
  ].map((section) => ({
    section: section as StoryLintResult['sections'][number]['section'],
    status: 'pass',
    present: true,
    content: 'Content',
    issues: [],
  })),
  issues: [],
  issueCount: 0,
  conformant: true,
  guidanceUrl: '/wiki?article=pm-story-template',
  acceptanceCriteriaText: '',
  vagueMatches: [],
};

const missingTestPlanResult: StoryLintResult = {
  ...conformantResult,
  sections: conformantResult.sections.map((section) =>
    section.section === 'Test Plan'
      ? {
          ...section,
          status: 'fail',
          present: false,
          content: '',
          issues: [
            {
              code: 'missing-section',
              section: 'Test Plan',
              message: 'Missing required section: Test Plan',
              hint: 'Add a "## 3. Test Plan" heading with content to the story draft.',
              guidanceUrl: '/wiki?article=pm-story-template',
            },
          ],
        }
      : section
  ),
  issues: [
    {
      code: 'missing-section',
      section: 'Test Plan',
      message: 'Missing required section: Test Plan',
      hint: 'Add a "## 3. Test Plan" heading with content to the story draft.',
      guidanceUrl: '/wiki?article=pm-story-template',
    },
  ],
  issueCount: 1,
  conformant: false,
};

function renderPage() {
  render(
    <MemoryRouter initialEntries={['/stories/create']}>
      <ProductOwnerDataProvider>
        <CreateStoryPage />
      </ProductOwnerDataProvider>
    </MemoryRouter>
  );
}

function LocationProbe() {
  const { pathname, search, hash } = useLocation();
  return <div data-testid="location">{`${pathname}${search}${hash}`}</div>;
}

describe('CreateStoryPage', () => {
  it('renders the template selector, usage analytics, and on-demand version history', async () => {
    vi.mocked(suggestNext).mockResolvedValue(emptySuggestion);
    renderPage();

    expect(screen.getByRole('heading', { name: 'Story template' })).toBeVisible();
    const selector = screen.getByRole('combobox', { name: 'Story template' });
    const templateLabel = `${defaultTemplate.name} (v1)`;
    await waitFor(() => expect(selector).toHaveTextContent(templateLabel));
    const user = userEvent.setup();
    await user.click(selector);
    expect(
      await screen.findByRole('option', { name: templateLabel, selected: true })
    ).toBeVisible();
    await user.keyboard('{Escape}');
    expect(screen.getByRole('heading', { name: 'Story template analytics' })).toBeVisible();
    expect(await screen.findByText('4 use(s) · 3 field edit(s)')).toBeVisible();
    expect(screen.getByText(/Top edited fields: description \(2\), title \(1\)/)).toBeVisible();
    const button = screen.getByRole('button', {
      name: `View versions for ${defaultTemplate.name}`,
    });
    expect(button).toHaveAttribute('aria-expanded', 'false');
    expect(getStoryTemplateVersions).not.toHaveBeenCalled();
    fireEvent.click(button);
    expect(await screen.findByText('default@v1')).toBeVisible();
    expect(screen.getByText('Current')).toBeVisible();
    const hideButton = screen.getByRole('button', {
      name: `Hide versions for ${defaultTemplate.name}`,
    });
    expect(hideButton).toHaveAttribute('aria-expanded', 'true');
    fireEvent.click(hideButton);
    expect(screen.queryByText('default@v1')).not.toBeInTheDocument();
    fireEvent.click(button);
    expect(screen.getByText('default@v1')).toBeVisible();
    expect(getStoryTemplateVersions).toHaveBeenCalledExactlyOnceWith('default');
  });

  it('uses the selected template when creating from an idea and refreshes usage', async () => {
    vi.mocked(suggestNext).mockResolvedValue(emptySuggestion);
    vi.mocked(getStoryTemplates).mockResolvedValueOnce({
      items: [
        defaultTemplate,
        { ...defaultTemplate, id: 'bug', name: 'Bug fix', version_id: 'bug@v1' },
      ],
      total: 2,
    });
    vi.mocked(createStoryFromInput).mockResolvedValueOnce({
      identifier: 'COM-778',
      title: 'Fix loading',
      description: '',
      priority: null,
      url: null,
    });
    renderPage();

    await chooseSelectOption(
      screen.getByRole('combobox', { name: 'Story template' }),
      'Bug fix (v1)'
    );
    fireEvent.change(screen.getByRole('textbox', { name: 'Story idea' }), {
      target: { value: 'Fix loading' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Create story' }));
    expect(await screen.findByText('COM-778')).toBeVisible();
    expect(createStoryFromInput).toHaveBeenCalledWith('Fix loading', undefined, 'bug');
    expect(getStoryTemplateAnalytics).toHaveBeenCalledTimes(2);
  });

  it('renders the existing focus controls and category management in the inline panel', async () => {
    vi.mocked(suggestNext).mockResolvedValue(emptySuggestion);
    renderPage();

    const panel = screen.getByRole('region', { name: 'Focus areas' });
    expect(panel).toHaveAttribute('id', 'focus');
    const focusPanel = within(panel);
    expect(focusPanel.getByRole('heading', { name: 'Focus areas', level: 2 })).toBeVisible();
    expect(focusPanel.getByRole('button', { name: 'Suggest' })).toBeVisible();
    expect(focusPanel.getByRole('textbox', { name: 'Product owner focus' })).toBeVisible();
    expect(focusPanel.getByRole('heading', { name: 'Focus areas (categories)' })).toBeVisible();
    expect(focusPanel.getByRole('textbox', { name: 'Focus area name' })).toBeVisible();
    expect(
      await focusPanel.findByRole('button', { name: 'Feature A', pressed: true })
    ).toBeVisible();
  });

  it('can apply a suggestion, set a custom focus, and clear it alongside category management', async () => {
    vi.mocked(suggestNext).mockResolvedValue(emptySuggestion);
    vi.mocked(suggestFocus).mockResolvedValueOnce({
      focus: 'Backup hardening',
      reasoning: 'Reduce recovery time.',
    });
    vi.mocked(setFocus)
      .mockResolvedValueOnce('Backup hardening')
      .mockResolvedValueOnce('Admin PWA')
      .mockResolvedValueOnce(null);
    renderPage();

    const panel = within(screen.getByRole('region', { name: 'Focus areas' }));
    fireEvent.click(panel.getByRole('button', { name: 'Suggest' }));
    expect(await panel.findByText('Reduce recovery time.')).toBeVisible();
    fireEvent.click(panel.getByRole('button', { name: 'Apply this focus' }));
    expect(await panel.findByText(/current focus/)).toBeVisible();
    expect(setFocus).toHaveBeenLastCalledWith('Backup hardening');

    fireEvent.change(panel.getByRole('textbox', { name: 'Product owner focus' }), {
      target: { value: ' Admin PWA ' },
    });
    fireEvent.keyDown(panel.getByRole('textbox', { name: 'Product owner focus' }), {
      key: 'Enter',
    });
    expect(await panel.findByText('Admin PWA')).toBeVisible();
    expect(setFocus).toHaveBeenLastCalledWith('Admin PWA');

    fireEvent.click(panel.getByRole('button', { name: 'Clear' }));
    expect(await panel.findByText(/No focus set/)).toBeVisible();
    expect(setFocus).toHaveBeenLastCalledWith('');
    expect(panel.getByRole('button', { name: 'Feature A', pressed: true })).toBeVisible();
  });

  it('follows the legacy focus redirect and scrolls to the inline panel', async () => {
    vi.mocked(suggestNext).mockResolvedValue(emptySuggestion);
    const prototype = HTMLElement.prototype;
    const original = Object.getOwnPropertyDescriptor(prototype, 'scrollIntoView');
    const scrollIntoView = vi.fn();
    Object.defineProperty(prototype, 'scrollIntoView', {
      configurable: true,
      value: scrollIntoView,
    });

    try {
      render(
        <MemoryRouter initialEntries={['/product-owner/focus']}>
          <Routes>
            {buildRedirectRoutes()}
            <Route
              path="/stories/create"
              element={
                <ProductOwnerDataProvider>
                  <CreateStoryPage />
                  <LocationProbe />
                </ProductOwnerDataProvider>
              }
            />
          </Routes>
        </MemoryRouter>
      );

      expect(await screen.findByTestId('location')).toHaveTextContent(/^\/stories\/create#focus$/);
      const panel = screen.getByRole('region', { name: 'Focus areas' });
      expect(panel).toBeVisible();
      expect(scrollIntoView).toHaveBeenCalledWith({ block: 'start' });
      expect(scrollIntoView.mock.contexts).toContain(panel);
    } finally {
      if (original) Object.defineProperty(prototype, 'scrollIntoView', original);
      else Reflect.deleteProperty(prototype, 'scrollIntoView');
    }
  });

  it('marks Create Story current in the story workspace navigation', async () => {
    vi.mocked(suggestNext).mockResolvedValue(emptySuggestion);
    renderPage();
    const nav = within(screen.getByRole('navigation', { name: 'Story pages' }));
    expect(nav.getByRole('link', { name: 'Create Story', current: 'page' })).toBeTruthy();
    await waitFor(() => expect(suggestNext).toHaveBeenCalled());
  });

  it('shows backlog details in ranked suggestions and preserves the decision actions', async () => {
    vi.mocked(suggestNext).mockResolvedValue({
      recommendation: 'Build X',
      backlog: [
        { identifier: 'COM-1', title: 'First story', priority: 3, epic: null },
        { identifier: 'COM-2', title: 'Second story', priority: 2, epic: null },
      ],
      focus_mapped: true,
    });
    vi.mocked(getBacklog).mockResolvedValue([
      {
        identifier: 'COM-1',
        title: 'First story',
        state: 'Backlog',
        priority: 3,
        assignee: null,
        parent: null,
        url: null,
        description: null,
        created_at: '2026-12-10T09:43:20Z',
        labels: ['Backend'],
      },
    ]);
    vi.mocked(decideNextStory).mockResolvedValue({
      decision: 'later',
      title: 'First story',
      identifier: null,
    });
    renderPage();

    const first = (await screen.findByText('#1 next')).closest('li');
    if (!first) throw new Error('Suggestion row not found');
    const row = within(first);
    expect(await row.findByText('Backlog')).toBeTruthy();
    expect(row.getByText('Backend')).toBeTruthy();
    expect(row.getByText(/Created/)).toBeTruthy();
    expect(row.getByRole('button', { name: 'Pick this now' })).toBeTruthy();
    fireEvent.click(row.getByRole('button', { name: 'For later' }));
    await waitFor(() =>
      expect(decideNextStory).toHaveBeenCalledWith('COM-1', 'First story', 'later')
    );
    expect(await row.findByText('⏸ Later')).toBeTruthy();
    expect(screen.getByText('#2')).toBeTruthy();
    expect(screen.getByText('Backlog details unavailable.')).toBeTruthy();
  });

  it('shows a retry when backlog details fail to load', async () => {
    vi.mocked(suggestNext).mockResolvedValue({
      recommendation: 'Build X',
      backlog: [{ identifier: 'COM-1', title: 'First story', priority: 3, epic: null }],
      focus_mapped: true,
    });
    vi.mocked(getBacklog).mockRejectedValueOnce(new Error('backend unavailable'));
    renderPage();

    expect(await screen.findByText(/Backlog data may be out of date/)).toBeTruthy();
    vi.mocked(getBacklog).mockResolvedValue([]);
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('Backlog details unavailable.')).toBeTruthy();
  });

  it('discloses the full reasoning underneath the suggested story', async () => {
    const recommendation = 'Full LLM rationale for COM-1.';
    const pickReason =
      'Only unstarted Ready story; weighted by profile allocation; no sequencing conflict';
    vi.mocked(suggestNext).mockResolvedValue({
      ...rankedSuggestion,
      recommendation,
      pick_reason: pickReason,
      allocation_weighted: true,
      ready_only: true,
      sequencing_conflict: false,
    });
    renderPage();

    const suggestion = (await screen.findByText('#1 next')).closest('li');
    if (!suggestion) throw new Error('Suggestion row not found');
    const row = within(suggestion);
    expect(row.getByText('Why this pick:')).toBeTruthy();
    expect(row.getByText(/weighted by profile allocation/)).toBeTruthy();
    const showName = `Show full pick reasoning: Why this pick: ${pickReason}`;
    const trigger = row.getByRole('button', { name: showName });
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(trigger.classList.contains('min-h-11')).toBe(true);
    expect(trigger.getAttribute('title')).toContain(recommendation);
    trigger.focus();
    expect(document.activeElement).toBe(trigger);

    fireEvent.click(trigger);
    const collapse = row.getByRole('button', {
      name: `Hide full pick reasoning: Why this pick: ${pickReason}`,
    });
    expect(collapse.getAttribute('aria-expanded')).toBe('true');
    const region = row.getByRole('region', { name: 'Full pick reasoning' });
    expect(region.id).toBe(trigger.getAttribute('aria-controls'));
    expect(within(region).getByText(recommendation)).toBeTruthy();

    fireEvent.click(collapse);
    expect(row.queryByRole('region', { name: 'Full pick reasoning' })).toBeNull();
    expect(row.getByRole('button', { name: showName }).getAttribute('aria-expanded')).toBe('false');

    vi.mocked(suggestNext).mockReturnValueOnce(new Promise(() => {}));
    fireEvent.click(screen.getByRole('button', { name: 'Refresh suggestion' }));
    expect(screen.getByText('Loading')).toBeTruthy();
    expect(row.queryByText('Why this pick:')).toBeNull();
  });

  it.each([undefined, '', '   ', null])(
    'omits the Why line for pick_reason %j',
    async (pick_reason) => {
      vi.mocked(suggestNext).mockResolvedValue({ ...rankedSuggestion, pick_reason });
      renderPage();

      expect(await screen.findByText('#1 next')).toBeTruthy();
      expect(screen.queryByText('Why this pick:')).toBeNull();
    }
  );

  it('shows loading skeleton while the next-story suggestion is pending', async () => {
    vi.mocked(suggestNext).mockReturnValue(new Promise(() => {}));
    renderPage();

    await screen.findByRole('button', { name: 'Feature A', pressed: true });
    expect(screen.getByText('Loading')).toBeTruthy();
    expect(screen.queryByText('Why this pick:')).toBeNull();
  });

  it('shows the empty next-story recommendation state', async () => {
    vi.mocked(suggestNext).mockResolvedValue({
      ...emptySuggestion,
      pick_reason: 'No eligible stories',
    });
    renderPage();

    expect(await screen.findByText('No next-story recommendation is available.')).toBeTruthy();
    expect(screen.queryByText('Why this pick:')).toBeNull();
  });

  it('shows an error and retries the next-story suggestion', async () => {
    vi.mocked(suggestNext).mockRejectedValueOnce(new Error('backend unavailable'));
    renderPage();

    expect(await screen.findByText('Could not reach the product-owner backend.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Retry' })).toBeTruthy();

    vi.mocked(suggestNext).mockResolvedValue(successSuggestion);
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));

    expect(await screen.findByText('Build X')).toBeTruthy();
  });

  it('lints and adds a proposed story to the board', async () => {
    vi.mocked(suggestNext).mockResolvedValue(emptySuggestion);
    vi.mocked(suggestStory).mockResolvedValue({
      title: 'Add audit log',
      description:
        '## 1. Context\nWhy\n## 2. Acceptance Criteria\nReturns 200\n## 3. Test Plan\nUnit tests\n## 4. Definition of Done\nTests green\n## 5. Dependencies\nNone',
      priority: 2,
    });
    vi.mocked(createStory).mockResolvedValue({
      identifier: 'COM-777',
      url: null,
    });
    renderPage();

    fireEvent.click(await screen.findByRole('tab', { name: /Proposed story/ }));
    const description = await screen.findByRole('textbox', {
      name: 'Story draft (template sections)',
    });
    expect(description).toHaveProperty('value', expect.stringContaining('## 3. Test Plan'));
    expect(screen.getByText('Story conformance')).toBeTruthy();
    expect(screen.getByText('0 issues')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Add to board' }));
    await waitFor(() =>
      expect(createStory).toHaveBeenCalledWith(
        'Add audit log',
        expect.stringContaining('## 1. Context'),
        2,
        ''
      )
    );
    expect(await screen.findByText('COM-777')).toBeTruthy();
  });
  it('does not block submission when the linter reports missing sections', async () => {
    vi.mocked(suggestNext).mockResolvedValue(emptySuggestion);
    vi.mocked(suggestStory).mockResolvedValue({
      title: 'Add audit log',
      description: 'Draft',
      priority: 2,
    });
    vi.mocked(createStory).mockResolvedValue({
      identifier: 'COM-777',
      url: null,
    });
    vi.mocked(lintStoryDraft).mockReturnValue(missingTestPlanResult);
    renderPage();

    fireEvent.click(await screen.findByRole('tab', { name: /Proposed story/ }));
    expect(await screen.findByText('Missing required section: Test Plan')).toBeTruthy();
    const addButton = screen.getByRole('button', { name: 'Add to board' });
    expect(addButton).toHaveProperty('disabled', false);
    fireEvent.click(addButton);
    await waitFor(() => expect(createStory).toHaveBeenCalled());
    expect(await screen.findByText('COM-777')).toBeTruthy();
  });

  it('fails soft when the linter is unavailable and still submits', async () => {
    vi.mocked(suggestNext).mockResolvedValue(emptySuggestion);
    vi.mocked(suggestStory).mockResolvedValue({
      title: 'Add audit log',
      description: 'Draft',
      priority: 2,
    });
    vi.mocked(createStory).mockResolvedValue({
      identifier: 'COM-777',
      url: null,
    });
    vi.mocked(lintStoryDraft).mockImplementation(() => {
      throw new Error('unavailable');
    });
    renderPage();

    fireEvent.click(await screen.findByRole('tab', { name: /Proposed story/ }));
    expect(
      await screen.findByText('Story linter is unavailable — you can still submit this draft.')
    ).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Add to board' }));
    await waitFor(() => expect(createStory).toHaveBeenCalled());
    expect(await screen.findByText('COM-777')).toBeTruthy();
  });

  it('passes edited fields to linting and submission and records them against the generated template', async () => {
    vi.mocked(suggestNext).mockResolvedValue(emptySuggestion);
    vi.mocked(getStoryTemplates).mockResolvedValueOnce({
      items: [
        defaultTemplate,
        { ...defaultTemplate, id: 'bug', name: 'Bug fix', version_id: 'bug@v1' },
      ],
      total: 2,
    });
    vi.mocked(suggestStory).mockResolvedValueOnce({
      title: 'Add audit log',
      description: 'Draft',
      priority: 2,
      template_id: 'default',
      template_version: 1,
      template_version_id: 'default@v1',
    });
    vi.mocked(createStory).mockResolvedValue({
      identifier: 'COM-777',
      url: null,
    });
    renderPage();

    fireEvent.click(await screen.findByRole('tab', { name: /Proposed story/ }));
    const description = await screen.findByRole('textbox', {
      name: 'Story draft (template sections)',
    });
    const criteria = screen.getByRole('textbox', { name: 'Acceptance criteria (optional)' });
    expect(suggestStory).toHaveBeenCalledWith('default');
    await chooseSelectOption(
      screen.getByRole('combobox', { name: 'Story template' }),
      'Bug fix (v1)'
    );
    fireEvent.change(description, { target: { value: 'Edited draft' } });
    fireEvent.change(criteria, { target: { value: 'Returns 201' } });
    await waitFor(() =>
      expect(lintStoryDraft).toHaveBeenLastCalledWith({
        title: 'Add audit log',
        description: 'Edited draft',
        acceptanceCriteria: 'Returns 201',
      })
    );
    fireEvent.click(screen.getByRole('button', { name: 'Add to board' }));
    await waitFor(() =>
      expect(createStory).toHaveBeenCalledWith('Add audit log', 'Edited draft', 2, 'Returns 201')
    );
    expect(await screen.findByText('COM-777')).toBeVisible();
    expect(recordStoryTemplateEdits).toHaveBeenCalledExactlyOnceWith('default', [
      'description',
      'acceptance_criteria',
    ]);
    expect(getStoryTemplateAnalytics).toHaveBeenCalledTimes(3);
  });

  it('omits the profile selector and profile label from create and proposed-story forms', async () => {
    vi.mocked(suggestNext).mockResolvedValue(emptySuggestion);
    vi.mocked(suggestStory).mockResolvedValue({
      title: 'Add audit log',
      description: 'Draft',
      priority: 2,
    });
    renderPage();

    expect(screen.queryByRole('combobox', { name: /profile/i })).not.toBeInTheDocument();
    expect(screen.queryByText(/gets the label profile:/i)).not.toBeInTheDocument();

    fireEvent.click(await screen.findByRole('tab', { name: /Proposed story/ }));
    await screen.findByRole('textbox', { name: 'Story draft (template sections)' });
    expect(screen.queryByRole('combobox', { name: /profile/i })).not.toBeInTheDocument();
    expect(screen.queryByText(/This story will get the label profile:/i)).not.toBeInTheDocument();
  });

  it('switches PO tool tabs and retries failed backend calls', async () => {
    vi.mocked(suggestNext).mockRejectedValueOnce(new Error('next down'));
    renderPage();

    expect(await screen.findByText(/Could not reach the product-owner backend/)).toBeVisible();
    vi.mocked(suggestNext).mockResolvedValueOnce(emptySuggestion);
    vi.mocked(getBacklog).mockResolvedValueOnce([]);
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    await waitFor(() => expect(suggestNext).toHaveBeenCalledTimes(2));

    vi.mocked(suggestImprovements).mockResolvedValueOnce({
      improvements: [{ title: 'Improve X', description: 'Do X', priority: 2 }],
    });
    fireEvent.click(screen.getByRole('tab', { name: /Improvements/ }));
    expect(await screen.findByText('Improve X')).toBeVisible();

    vi.mocked(getPoDigest).mockRejectedValueOnce(new Error('digest down'));
    fireEvent.click(screen.getByRole('tab', { name: /Digest/ }));
    expect(await screen.findByText(/Could not reach the product-owner backend/)).toBeVisible();
    vi.mocked(getPoDigest).mockResolvedValueOnce({
      next: 'Next step body',
      improvements: 'Improvement body',
      drift: 'Drift body',
    });
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('Next step body')).toBeVisible();

    vi.mocked(suggestNext).mockResolvedValueOnce(emptySuggestion);
    vi.mocked(getBacklog).mockResolvedValueOnce([]);
    fireEvent.click(screen.getByRole('tab', { name: /Next story/ }));
    expect(await screen.findByText('No next-story recommendation is available.')).toBeVisible();
  });
});
