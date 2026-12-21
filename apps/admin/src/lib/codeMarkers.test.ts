import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('aws-amplify/auth', () => ({
  fetchAuthSession: vi.fn().mockRejectedValue(new Error('none')),
}));

import { API_BASE, listCodeMarkers } from './helios';

describe('listCodeMarkers', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('GETs and returns the marker scan', async () => {
    const response = {
      items: [{ repo: 'micro-army', file: 'x.py', line: 12, marker: 'TODO', text: '# TODO' }],
      suppressions: [
        { repo: 'micro-army', file: 'x.py', line: 5, marker: 'noqa', text: '# noqa: E501' },
      ],
      count: 1,
    };
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify(response), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(listCodeMarkers()).resolves.toEqual(response);
    expect(fetchMock.mock.calls[0][0]).toBe(`${API_BASE}/api/v1/code/markers`);
  });

  it('defaults missing suppressions to an empty list', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify({ items: [], count: 0 }), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(listCodeMarkers()).resolves.toEqual({ items: [], suppressions: [], count: 0 });
  });

  it('throws on a non-ok response', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{}', { status: 502 })));

    await expect(listCodeMarkers()).rejects.toThrow('Code markers scan failed: 502');
  });

  it('preserves backend counts and normalizes missing count fields', async () => {
    const scan = {
      items: [{ repo: 'web', file: 'x.ts', line: 12, marker: 'TODO', text: '// TODO' }],
      suppressions: [
        { repo: 'web', file: 'x.ts', line: 5, marker: 'ts-ignore', text: '// @ts-ignore' },
      ],
      count: 1,
    };
    const counts = {
      real: 3,
      suppressed: 2,
      by_marker: { TODO: 3 },
      by_suppression: { 'ts-ignore': 2 },
      by_repo: { web: { real: 3, suppressed: 2 } },
    };
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ ...scan, counts })))
      .mockResolvedValueOnce(new Response(JSON.stringify({ ...scan, counts: {} })))
      .mockResolvedValueOnce(new Response(JSON.stringify(scan)));
    vi.stubGlobal('fetch', fetchMock);

    await expect(listCodeMarkers()).resolves.toEqual({ ...scan, counts });
    await expect(listCodeMarkers()).resolves.toEqual({
      ...scan,
      counts: { real: 1, suppressed: 1, by_marker: {}, by_suppression: {}, by_repo: {} },
    });
    expect((await listCodeMarkers()).counts).toBeUndefined();
  });
});
