import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { chooseSelectOption } from '../test/select';
import {
  createStoryFromSuggestion,
  dismissSiteSuggestion,
  listSiteSuggestions,
  runSiteSuggestions,
  SITE_HOME,
  SITE_VIMALMENON,
  type SiteSuggestion,
  type SiteSuggestionAgent,
} from '../lib/siteSuggestions';
import SiteSuggestionsPage from './SiteSuggestionsPage';

vi.mock('../lib/siteSuggestions', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../lib/siteSuggestions')>()),
  createStoryFromSuggestion: vi.fn(),
  dismissSiteSuggestion: vi.fn(),
  listSiteSuggestions: vi.fn(),
  runSiteSuggestions: vi.fn(),
}));

const suggestion: SiteSuggestion = {
  id: 'home-1',
  site: SITE_HOME,
  agent: 'seo',
  category: 'Metadata',
  title: 'Improve the homepage title',
  detail: 'Describe the product in the page title.',
  impact: 'high',
  page_url: `https://${SITE_HOME}/`,
  status: 'new',
  story_identifier: null,
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
};

const personalSuggestion: SiteSuggestion = {
  ...suggestion,
  id: 'personal-1',
  site: SITE_VIMALMENON,
  title: 'Describe the portfolio',
  page_url: `https://${SITE_VIMALMENON}/portfolio`,
};

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

function renderPage(agent: SiteSuggestionAgent = 'seo') {
  return render(
    <MemoryRouter>
      <SiteSuggestionsPage agent={agent} />
    </MemoryRouter>
  );
}

async function homeRow() {
  const region = await screen.findByRole('region', { name: SITE_HOME });
  return within(within(region).getByRole('listitem'));
}

function runButton(site: string) {
  return screen.getByRole('button', { name: `Run now for ${site}` });
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(listSiteSuggestions).mockResolvedValue([suggestion]);
});

afterEach(cleanup);

it('shows loading, then groups the matching suggestions by site', async () => {
  vi.mocked(listSiteSuggestions).mockResolvedValue([
    suggestion,
    personalSuggestion,
    { ...suggestion, id: 'other-agent', agent: 'content-strategist', title: 'Wrong agent' },
  ]);
  renderPage();

  expect(screen.getByRole('heading', { name: 'SEO' })).toBeTruthy();
  expect(screen.getByRole('status', { name: 'Loading site suggestions' })).toBeTruthy();
  expect(listSiteSuggestions).toHaveBeenCalledWith({ agent: 'seo' });

  const row = await homeRow();
  expect(row.getByRole('heading', { name: suggestion.title })).toBeTruthy();
  expect(row.getByText(suggestion.category)).toBeTruthy();
  expect(row.getByText(suggestion.detail)).toBeTruthy();
  expect(row.getByText('high impact')).toBeTruthy();
  expect(row.getByText('New')).toBeTruthy();
  const link = row.getByRole('link', { name: suggestion.page_url });
  expect(link.getAttribute('href')).toBe(suggestion.page_url);
  expect(link.getAttribute('target')).toBe('_blank');

  const personal = within(screen.getByRole('region', { name: SITE_VIMALMENON }));
  expect(personal.getByRole('heading', { name: personalSuggestion.title })).toBeTruthy();
  expect(screen.queryByText('Wrong agent')).toBeNull();
});

it('refetches and filters locally by site and status for the content agent', async () => {
  vi.mocked(listSiteSuggestions).mockResolvedValue([
    { ...suggestion, agent: 'content-strategist' },
    { ...personalSuggestion, agent: 'content-strategist' },
    {
      ...suggestion,
      agent: 'content-strategist',
      id: 'completed',
      title: 'Completed suggestion',
      status: 'story_created',
    },
  ]);
  renderPage('content-strategist');

  expect(screen.getByRole('heading', { name: 'Content Strategy' })).toBeTruthy();
  await screen.findByText(personalSuggestion.title);
  await chooseSelectOption(screen.getByRole('combobox', { name: 'Site' }), SITE_HOME);
  await screen.findByText(suggestion.title);
  expect(listSiteSuggestions).toHaveBeenLastCalledWith({
    agent: 'content-strategist',
    site: SITE_HOME,
  });
  expect(screen.queryByText(personalSuggestion.title)).toBeNull();

  await chooseSelectOption(screen.getByRole('combobox', { name: 'Status' }), 'Story created');
  await screen.findByText('Completed suggestion');
  expect(listSiteSuggestions).toHaveBeenLastCalledWith({
    agent: 'content-strategist',
    site: SITE_HOME,
    status: 'story_created',
  });
  expect(screen.queryByText(suggestion.title)).toBeNull();
});

it('shows the empty state when there are no suggestions', async () => {
  vi.mocked(listSiteSuggestions).mockResolvedValue([]);
  renderPage();
  expect(await screen.findByText('No suggestions match the selected filters.')).toBeTruthy();
});

it('retries a failed list request', async () => {
  vi.mocked(listSiteSuggestions).mockRejectedValueOnce(new Error('List unavailable'));
  renderPage();

  const alert = within(await screen.findByRole('alert'));
  expect(alert.getByText('List unavailable')).toBeTruthy();
  fireEvent.click(alert.getByRole('button', { name: 'Retry' }));

  expect(await screen.findByText(suggestion.title)).toBeTruthy();
  expect(listSiteSuggestions).toHaveBeenCalledTimes(2);
  expect(screen.queryByRole('alert')).toBeNull();
});

it('disables both run buttons, announces the count, and reloads the list', async () => {
  const pending = deferred<Awaited<ReturnType<typeof runSiteSuggestions>>>();
  vi.mocked(runSiteSuggestions).mockReturnValueOnce(pending.promise);
  vi.mocked(listSiteSuggestions)
    .mockResolvedValueOnce([suggestion])
    .mockResolvedValueOnce([suggestion, personalSuggestion]);
  renderPage();
  await homeRow();

  fireEvent.click(runButton(SITE_VIMALMENON));
  expect(runSiteSuggestions).toHaveBeenCalledWith(SITE_VIMALMENON);
  expect(runButton(SITE_HOME)).toHaveProperty('disabled', true);
  expect(runButton(SITE_VIMALMENON)).toHaveProperty('disabled', true);
  expect(listSiteSuggestions).toHaveBeenCalledTimes(1);

  pending.resolve({ site: SITE_VIMALMENON, created: 1, items: [personalSuggestion] });
  await screen.findByText(personalSuggestion.title);

  const announcement = screen.getByRole('status', { name: 'Run result' });
  expect(announcement.getAttribute('aria-live')).toBe('polite');
  expect(announcement.textContent).toBe(`${SITE_VIMALMENON}: 1 suggestion created.`);
  expect(listSiteSuggestions).toHaveBeenCalledTimes(2);
  expect(runButton(SITE_HOME)).toHaveProperty('disabled', false);
  expect(runButton(SITE_VIMALMENON)).toHaveProperty('disabled', false);
});

it('retries a failed run for the same site without dropping the list', async () => {
  vi.mocked(runSiteSuggestions)
    .mockRejectedValueOnce(new Error('Run unavailable'))
    .mockResolvedValueOnce({ site: SITE_HOME, created: 0, items: [] });
  renderPage();
  await homeRow();

  fireEvent.click(runButton(SITE_HOME));
  const alert = within(await screen.findByRole('alert'));
  expect(alert.getByText('Run unavailable')).toBeTruthy();
  expect(screen.getByText(suggestion.title)).toBeTruthy();
  expect(runButton(SITE_VIMALMENON)).toHaveProperty('disabled', false);

  fireEvent.click(alert.getByRole('button', { name: 'Retry' }));
  expect(await screen.findByText(`${SITE_HOME}: 0 suggestions created.`)).toBeTruthy();
  expect(runSiteSuggestions).toHaveBeenNthCalledWith(2, SITE_HOME);
  expect(screen.queryByRole('alert')).toBeNull();
});

it('disables row actions while creating a story, then shows the story link and status', async () => {
  const pending = deferred<{ identifier: string }>();
  vi.mocked(createStoryFromSuggestion).mockReturnValueOnce(pending.promise);
  renderPage();

  const row = await homeRow();
  const create = row.getByRole('button', { name: 'Create story' });
  const dismiss = row.getByRole('button', { name: 'Dismiss' });
  fireEvent.click(create);
  expect(createStoryFromSuggestion).toHaveBeenCalledWith(suggestion.id);
  expect(create).toHaveProperty('disabled', true);
  expect(dismiss).toHaveProperty('disabled', true);

  pending.resolve({ identifier: 'COM-9001' });
  const link = await row.findByRole('link', { name: 'COM-9001' });
  expect(link.getAttribute('href')).toBe('/stories/COM-9001');
  expect(row.getByText('Story created')).toBeTruthy();
  expect(create).toHaveProperty('disabled', true);
  expect(dismiss).toHaveProperty('disabled', true);
});

it('keeps the row and shows a create error inline', async () => {
  vi.mocked(createStoryFromSuggestion).mockRejectedValueOnce(new Error('Create unavailable'));
  renderPage();

  const row = await homeRow();
  const create = row.getByRole('button', { name: 'Create story' });
  fireEvent.click(create);
  expect((await row.findByRole('alert')).textContent).toContain('Create unavailable');
  expect(row.getByText(suggestion.title)).toBeTruthy();
  expect(row.getByText('New')).toBeTruthy();
  expect(create).toHaveProperty('disabled', false);
});

it('updates a dismissed row without refetching the list', async () => {
  vi.mocked(dismissSiteSuggestion).mockResolvedValueOnce(undefined);
  renderPage();

  const row = await homeRow();
  const dismiss = row.getByRole('button', { name: 'Dismiss' });
  fireEvent.click(dismiss);
  expect(dismissSiteSuggestion).toHaveBeenCalledWith(suggestion.id);
  expect(await row.findByText('Dismissed')).toBeTruthy();
  expect(dismiss).toHaveProperty('disabled', true);
  expect(listSiteSuggestions).toHaveBeenCalledTimes(1);
});

it('keeps the row and shows a dismiss error inline', async () => {
  vi.mocked(dismissSiteSuggestion).mockRejectedValueOnce(new Error('Dismiss unavailable'));
  renderPage();

  const row = await homeRow();
  const dismiss = row.getByRole('button', { name: 'Dismiss' });
  fireEvent.click(dismiss);
  expect((await row.findByRole('alert')).textContent).toContain('Dismiss unavailable');
  expect(row.getByText(suggestion.title)).toBeTruthy();
  expect(row.getByText('New')).toBeTruthy();
  expect(dismiss).toHaveProperty('disabled', false);
});
