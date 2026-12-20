import { afterEach, describe, expect, it, vi } from 'vitest';
import { getHestiaGroomingStatusList, type HestiaGroomingStatusListResponse } from './hestia';

vi.mock('aws-amplify/auth', () => ({
  fetchAuthSession: vi.fn().mockResolvedValue({ tokens: null }),
}));

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('getHestiaGroomingStatusList', () => {
  it('fetches grooming status and returns the items without the envelope', async () => {
    const payload: HestiaGroomingStatusListResponse = {
      items: [
        { promoted: 2, flagged: 1, split: 0, computed_at: '2026-12-20T00:00:00Z' },
        { promoted: 0, flagged: 0, split: 0 },
      ],
    };
    const fetchMock = vi.fn().mockResolvedValue(Response.json(payload));
    vi.stubGlobal('fetch', fetchMock);

    await expect(getHestiaGroomingStatusList()).resolves.toEqual(payload.items);
    expect(fetchMock).toHaveBeenCalledWith(expect.stringContaining('/po/grooming/status'), {
      headers: expect.objectContaining({ 'Content-Type': 'application/json' }),
    });
  });

  it.each([
    { name: 'missing items', payload: {} },
    { name: 'non-array items', payload: { items: 'nope' } },
    { name: 'null payload', payload: null },
    { name: 'bare array', payload: [{ promoted: 1, flagged: 0, split: 0 }] },
  ])('returns an empty list for $name', async ({ payload }) => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json(payload)));

    await expect(getHestiaGroomingStatusList()).resolves.toEqual([]);
  });

  it('returns an empty list when the response is not valid JSON', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('not JSON')));

    await expect(getHestiaGroomingStatusList()).resolves.toEqual([]);
  });

  it('drops nulls, primitives, and arrays from items', async () => {
    const valid = { promoted: 1, flagged: 0, split: 0 };
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(Response.json({ items: [valid, null, 'bad', []] }))
    );

    await expect(getHestiaGroomingStatusList()).resolves.toEqual([valid]);
  });

  it('throws with the status code on an unsuccessful response', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 500 })));

    await expect(getHestiaGroomingStatusList()).rejects.toThrow('Grooming status failed: 500');
  });
});
