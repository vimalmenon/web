import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('./helios', () => ({
  API_BASE: 'https://focus.test',
  apiHeaders: vi.fn().mockResolvedValue({}),
}));

import { clearActiveFocus, deleteFocusArea } from './oracle';

describe('Oracle focus area actions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValue(
          new Response(JSON.stringify({ focuses: ['Admin'], active: null }), { status: 200 })
        )
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('deleteFocusArea sends a DELETE request with the focus name', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(
        new Response(JSON.stringify({ focuses: ['Admin'], active: null }), { status: 200 })
      );
    vi.stubGlobal('fetch', fetchMock);

    const result = await deleteFocusArea('Growth');

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toBe('https://focus.test/api/v1/oracle/focus-areas');
    const request = fetchMock.mock.calls[0][1] as RequestInit;
    expect(request.method).toBe('DELETE');
    expect(JSON.parse(String(request.body))).toEqual({ name: 'Growth' });
    expect(result).toEqual({ focuses: ['Admin'], active: null });
  });

  it('deleteFocusArea surfaces the backend detail on non-ok responses', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(
        new Response(JSON.stringify({ detail: "Focus 'Growth' does not exist" }), { status: 400 })
      );
    vi.stubGlobal('fetch', fetchMock);

    await expect(deleteFocusArea('Growth')).rejects.toThrow("Focus 'Growth' does not exist");
  });

  it('deleteFocusArea uses a generic error when no detail is provided', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('{}', { status: 500 }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(deleteFocusArea('Growth')).rejects.toThrow('Failed to delete focus area: 500');
  });

  it('clearActiveFocus sends a POST request without a body', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(
        new Response(JSON.stringify({ focuses: ['Admin'], active: null }), { status: 200 })
      );
    vi.stubGlobal('fetch', fetchMock);

    const result = await clearActiveFocus();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toBe('https://focus.test/api/v1/oracle/focus-areas/clear');
    const request = fetchMock.mock.calls[0][1] as RequestInit;
    expect(request.method).toBe('POST');
    expect(request.body).toBeUndefined();
    expect(result).toEqual({ focuses: ['Admin'], active: null });
  });

  it('clearActiveFocus throws a generic error on non-ok responses', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('{}', { status: 502 }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(clearActiveFocus()).rejects.toThrow('Failed to clear active focus: 502');
  });
});
