import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('./helios', () => ({
  API_BASE: 'https://focus.test',
  apiHeaders: vi.fn().mockResolvedValue({ 'Content-Type': 'application/json' }),
}));

import {
  HUB_KNOWLEDGE_PUBLISH_URL,
  HUB_KNOWLEDGE_URL,
  listHubKnowledge,
  publishHubKnowledge,
} from './hubKnowledge';

const item = {
  id: 'K-1',
  title: 'Runbook',
  content: 'Steps',
  tags: ['ops'],
  created_at: '2026-01-01T00:00:00+00:00',
};

describe('hubKnowledge client', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('listHubKnowledge unwraps the items field from the ListResponse', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(
        new Response(JSON.stringify({ items: [item], total: 1 }), { status: 200 })
      );
    vi.stubGlobal('fetch', fetchMock);

    const result = await listHubKnowledge();

    expect(result).toEqual([item]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toBe(HUB_KNOWLEDGE_URL);
  });

  it('listHubKnowledge accepts a bare array response', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response(JSON.stringify([item]), { status: 200 }))
    );

    await expect(listHubKnowledge()).resolves.toEqual([item]);
  });

  it('listHubKnowledge propagates backend errors', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValue(
          new Response(JSON.stringify({ detail: 'hub store unavailable' }), { status: 503 })
        )
    );

    await expect(listHubKnowledge()).rejects.toThrow('hub store unavailable');
  });

  it('listHubKnowledge propagates network failures', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('network offline')));

    await expect(listHubKnowledge()).rejects.toThrow('network offline');
  });

  it('publishHubKnowledge posts the payload and returns the stored item', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify(item), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    const payload = { title: 'Runbook', content: 'Steps', tags: ['ops'] };
    const result = await publishHubKnowledge(payload);

    expect(result).toEqual(item);
    const [url, request] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(HUB_KNOWLEDGE_PUBLISH_URL);
    expect(request.method).toBe('POST');
    expect(JSON.parse(String(request.body))).toEqual(payload);
  });

  it('publishHubKnowledge unwraps a wrapped response item', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValue(
          new Response(JSON.stringify({ items: [item], total: 1 }), { status: 200 })
        )
    );

    await expect(publishHubKnowledge({ title: 'Runbook' })).resolves.toEqual(item);
  });

  it('publishHubKnowledge propagates errors on non-ok responses', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValue(
          new Response(JSON.stringify({ detail: 'title required' }), { status: 422 })
        )
    );

    await expect(publishHubKnowledge({ title: '' })).rejects.toThrow('title required');
  });

  it('publishHubKnowledge falls back to a status error without detail', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{}', { status: 502 })));

    await expect(publishHubKnowledge({ title: 'Runbook' })).rejects.toThrow(
      'Failed to publish hub knowledge: 502'
    );
  });
});
