import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('aws-amplify/auth', () => ({
  fetchAuthSession: vi.fn(),
  getCurrentUser: vi.fn(),
}));

vi.mock('./helios', () => ({
  API_BASE: 'https://telemetry.test',
  apiHeaders: vi.fn().mockResolvedValue({}),
}));

import { flushActivityEvents, trackActivity, trackEvent } from './telemetry';

describe('activity telemetry', () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{}', { status: 200 })));
    await flushActivityEvents();
    vi.clearAllMocks();
  });

  it('enqueues an event without posting immediately', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('{}', { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    await trackActivity('page_view');

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('flushes events to the structured endpoint', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('{}', { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    await trackActivity('page_view');
    await flushActivityEvents();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, request] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url.endsWith('/api/v1/events')).toBe(true);
    const body = JSON.parse(String(request.body)) as { events: Array<Record<string, unknown>> };
    expect(body.events).toHaveLength(1);
    expect(body.events[0].type).toBe('page_view');
    expect(typeof body.events[0].session).toBe('string');
    expect(typeof body.events[0].timestamp).toBe('string');
  });

  it('re-queues events when a flush fails', async () => {
    const fetchMock = vi
      .fn()
      .mockRejectedValueOnce(new Error('network failure'))
      .mockResolvedValueOnce(new Response('{}', { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    await trackActivity('interaction');
    await flushActivityEvents();
    await flushActivityEvents();

    expect(fetchMock).toHaveBeenCalledTimes(2);
    const request = fetchMock.mock.calls[1][1] as RequestInit;
    const body = JSON.parse(String(request.body)) as { events: Array<Record<string, unknown>> };
    expect(body.events[0].type).toBe('interaction');
  });

  it('emits and flushes session_end on page close', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('{}', { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    window.dispatchEvent(new Event('pagehide'));
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalled());

    const [url, request] = fetchMock.mock.calls[fetchMock.mock.calls.length - 1] as [
      string,
      RequestInit,
    ];
    expect(url.endsWith('/api/v1/events')).toBe(true);
    expect(request.keepalive).toBe(true);
    const body = JSON.parse(String(request.body)) as { events: Array<Record<string, unknown>> };
    expect(body.events[body.events.length - 1]?.type).toBe('session_end');
  });

  it('keeps the legacy telemetry function working', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('{}', { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    await trackEvent('session_start');

    expect(fetchMock.mock.calls[0][0]).toBe('https://telemetry.test/api/v1/telemetry');
  });
});
