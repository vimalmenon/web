import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  createStoryFromSuggestion,
  dismissSiteSuggestion,
  listSiteSuggestions,
  runSiteSuggestions,
  SITE_HOME,
  SITE_VIMALMENON,
  SITES,
  type SiteSuggestion,
} from './siteSuggestions';

vi.mock('./helios', () => ({
  API_BASE: 'https://hestia.test',
  apiHeaders: vi.fn(async () => ({
    'Content-Type': 'application/json',
    Authorization: 'Bearer tok',
  })),
}));

const suggestion: SiteSuggestion = {
  id: 's-1',
  site: SITE_HOME,
  agent: 'seo',
  category: 'Metadata',
  title: 'Improve the title',
  detail: 'Add a clear page title.',
  impact: 'high',
  page_url: `https://${SITE_HOME}/`,
  status: 'new',
  story_identifier: null,
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
};

function response(body: unknown, status = 200, statusText = 'OK') {
  return new Response(JSON.stringify(body), {
    status,
    statusText,
    headers: { 'Content-Type': 'application/json' },
  });
}

const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
  fetchMock.mockReset();
});

describe('siteSuggestions client', () => {
  it('lists suggestions for an agent and unwraps items', async () => {
    fetchMock.mockResolvedValueOnce(response({ items: [suggestion], total: 1 }));

    await expect(listSiteSuggestions({ agent: 'seo' }, fetchMock)).resolves.toEqual([suggestion]);
    expect(fetchMock).toHaveBeenCalledWith(
      'https://hestia.test/api/v1/site-suggestions?agent=seo',
      {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer tok',
        },
      }
    );
  });

  it('includes site and status filters in the query string', async () => {
    fetchMock.mockResolvedValueOnce(response({ items: [], total: 0 }));

    await expect(
      listSiteSuggestions(
        { agent: 'content-strategist', site: SITE_VIMALMENON, status: 'story_created' },
        fetchMock
      )
    ).resolves.toEqual([]);
    expect(fetchMock.mock.calls[0]?.[0]).toBe(
      `https://hestia.test/api/v1/site-suggestions?agent=content-strategist&site=${SITE_VIMALMENON}&status=story_created`
    );
  });

  it('throws the API detail on a failed list request', async () => {
    fetchMock.mockResolvedValueOnce(
      response({ detail: 'suggestion store unavailable' }, 503, 'Service Unavailable')
    );

    await expect(listSiteSuggestions({ agent: 'seo' }, fetchMock)).rejects.toThrow(
      'Site suggestions request failed (503): suggestion store unavailable'
    );
  });

  it('falls back to plain text and status text for failed requests', async () => {
    fetchMock.mockResolvedValueOnce(
      new Response('bad gateway', { status: 502, statusText: 'Bad Gateway' })
    );
    await expect(listSiteSuggestions({ agent: 'seo' }, fetchMock)).rejects.toThrow(
      'Site suggestions request failed (502): bad gateway'
    );

    fetchMock.mockResolvedValueOnce(new Response('', { status: 500, statusText: 'Server Error' }));
    await expect(listSiteSuggestions({ agent: 'seo' }, fetchMock)).rejects.toThrow(
      'Site suggestions request failed (500): Server Error'
    );
  });

  it('runs both site-review agents for a site', async () => {
    const runResult = { site: SITE_HOME, created: 2, items: [suggestion] };
    fetchMock.mockResolvedValueOnce(response(runResult));

    await expect(runSiteSuggestions(SITE_HOME, fetchMock)).resolves.toEqual(runResult);
    expect(fetchMock).toHaveBeenCalledWith('https://hestia.test/api/v1/site-suggestions/run', {
      method: 'POST',
      body: JSON.stringify({ site: SITE_HOME }),
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer tok',
      },
    });
  });

  it('creates a story from a suggestion and encodes the id', async () => {
    fetchMock.mockResolvedValueOnce(response({ identifier: 'COM-9001' }));

    await expect(createStoryFromSuggestion('id/with space', fetchMock)).resolves.toEqual({
      identifier: 'COM-9001',
    });
    expect(fetchMock).toHaveBeenCalledWith(
      'https://hestia.test/api/v1/site-suggestions/id%2Fwith%20space/create-story',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer tok',
        },
      }
    );
  });

  it('dismisses a suggestion and rejects on server errors', async () => {
    fetchMock.mockResolvedValueOnce(response({}));
    await expect(dismissSiteSuggestion('s-1', fetchMock)).resolves.toBeUndefined();
    expect(fetchMock).toHaveBeenCalledWith(
      'https://hestia.test/api/v1/site-suggestions/s-1/dismiss',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer tok',
        },
      }
    );

    fetchMock.mockResolvedValueOnce(response({ detail: 'not found' }, 404, 'Not Found'));
    await expect(dismissSiteSuggestion('missing', fetchMock)).rejects.toThrow(
      'Site suggestions request failed (404): not found'
    );
  });

  it('exposes the two supported sites', () => {
    expect(SITES).toEqual([SITE_HOME, SITE_VIMALMENON]);
  });
});
