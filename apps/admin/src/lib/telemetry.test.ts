import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('aws-amplify/auth', () => ({
  fetchAuthSession: vi.fn(),
  getCurrentUser: vi.fn(),
}));

vi.mock('./helios', () => ({
  API_BASE: 'https://telemetry.test',
  apiHeaders: vi.fn().mockResolvedValue({}),
}));

import {
  flushActivityEvents,
  initErrorTracking,
  initInteractionTracking,
  initPageViewTracking,
  trackActivity,
  trackEvent,
} from './telemetry';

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

  it('emits an error event for a window error', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('{}', { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    initErrorTracking();
    window.dispatchEvent(new ErrorEvent('error', { message: 'boom', error: new Error('boom') }));
    await new Promise((resolve) => setTimeout(resolve, 0));
    await flushActivityEvents();

    const request = fetchMock.mock.calls[0][1] as RequestInit;
    const body = JSON.parse(String(request.body)) as { events: Array<Record<string, unknown>> };
    expect(body.events[body.events.length - 1]?.type).toBe('error');
    expect(body.events[body.events.length - 1]?.message).toBe('boom');
    expect(body.events[body.events.length - 1]?.stack).toBeTruthy();
  });

  it('emits an error event for an unhandled rejection', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('{}', { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    initErrorTracking();
    const event = new Event('unhandledrejection');
    Object.defineProperties(event, {
      promise: { value: Promise.resolve() },
      reason: { value: new Error('rejected') },
    });
    window.dispatchEvent(event);
    await new Promise((resolve) => setTimeout(resolve, 0));
    await flushActivityEvents();

    const request = fetchMock.mock.calls[0][1] as RequestInit;
    const body = JSON.parse(String(request.body)) as { events: Array<Record<string, unknown>> };
    expect(body.events[body.events.length - 1]?.type).toBe('error');
    expect(body.events[body.events.length - 1]?.message).toBe('rejected');
  });

  it('initializes error tracking only once', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('{}', { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    initErrorTracking();
    initErrorTracking();
    window.dispatchEvent(new ErrorEvent('error', { message: 'once' }));
    await new Promise((resolve) => setTimeout(resolve, 0));
    await flushActivityEvents();

    const request = fetchMock.mock.calls[0][1] as RequestInit;
    const body = JSON.parse(String(request.body)) as { events: Array<Record<string, unknown>> };
    expect(body.events.filter((event) => event.type === 'error')).toHaveLength(1);
  });

  it('tracks initial and navigated page views once with the previous path as referrer', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('{}', { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    const initialPath = window.location.pathname;

    initPageViewTracking();
    await new Promise((resolve) => setTimeout(resolve, 0));
    await flushActivityEvents();

    const initialBody = JSON.parse(String(fetchMock.mock.calls[0][1].body)) as {
      events: Array<Record<string, unknown>>;
    };
    expect(initialBody.events).toContainEqual(
      expect.objectContaining({ type: 'page_view', page: initialPath })
    );

    initPageViewTracking();
    history.pushState({}, '', '/dashboard');
    await new Promise((resolve) => setTimeout(resolve, 0));
    await flushActivityEvents();

    const body = JSON.parse(String(fetchMock.mock.calls[1][1].body)) as {
      events: Array<Record<string, unknown>>;
    };
    expect(body.events).toContainEqual(
      expect.objectContaining({
        type: 'page_view',
        page: '/dashboard',
        referrer: initialPath,
      })
    );
    expect(
      fetchMock.mock.calls.flatMap(([, request]) => {
        const requestBody = JSON.parse(String((request as RequestInit).body)) as {
          events: Array<Record<string, unknown>>;
        };
        return requestBody.events.filter((event) => event.type === 'page_view');
      })
    ).toHaveLength(2);
  });

  it('tracks form submits with a form descriptor', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('{}', { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    const form = document.createElement('form');
    form.setAttribute('aria-label', 'Sign in');
    document.body.appendChild(form);

    initInteractionTracking();
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    await new Promise((resolve) => setTimeout(resolve, 0));
    await flushActivityEvents();

    const body = JSON.parse(String(fetchMock.mock.calls[0][1].body)) as {
      events: Array<Record<string, unknown>>;
    };
    expect(body.events).toContainEqual(
      expect.objectContaining({
        type: 'interaction',
        element: 'form:Sign in',
        message: 'submit',
        page: window.location.pathname,
      })
    );
    form.remove();
  });

  it('tracks tab clicks before button clicks and skips disabled tabs', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('{}', { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    const tab = document.createElement('button');
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-label', 'Overview');
    document.body.appendChild(tab);
    const disabledTab = document.createElement('button');
    disabledTab.setAttribute('role', 'tab');
    disabledTab.disabled = true;
    document.body.appendChild(disabledTab);

    initInteractionTracking();
    tab.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    disabledTab.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    await new Promise((resolve) => setTimeout(resolve, 0));
    await flushActivityEvents();

    const body = JSON.parse(String(fetchMock.mock.calls[0][1].body)) as {
      events: Array<Record<string, unknown>>;
    };
    expect(body.events).toHaveLength(1);
    expect(body.events[0]).toMatchObject({
      type: 'interaction',
      element: 'tab:Overview',
      message: 'tab_switch',
    });
    tab.remove();
    disabledTab.remove();
  });

  it('tracks button clicks with descriptor precedence and initializes once', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('{}', { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    const button = document.createElement('button');
    button.setAttribute('aria-label', 'Save changes');
    button.setAttribute('data-testid', 'save-button');
    button.textContent = 'Save';
    document.body.appendChild(button);

    initInteractionTracking();
    initInteractionTracking();
    button.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    await new Promise((resolve) => setTimeout(resolve, 0));
    await flushActivityEvents();

    const body = JSON.parse(String(fetchMock.mock.calls[0][1].body)) as {
      events: Array<Record<string, unknown>>;
    };
    expect(body.events).toHaveLength(1);
    expect(body.events[0]).toMatchObject({
      type: 'interaction',
      element: 'button:Save changes',
      message: 'click',
      page: window.location.pathname,
    });
    button.remove();
  });

  it('keeps the legacy telemetry function working', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('{}', { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    await trackEvent('session_start');

    expect(fetchMock.mock.calls[0][0]).toBe('https://telemetry.test/api/v1/telemetry');
  });
});
