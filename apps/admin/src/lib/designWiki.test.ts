import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('aws-amplify/auth', () => ({
  fetchAuthSession: vi.fn().mockRejectedValue(new Error('none')),
}));

import { API_BASE, getDesignReviewHistory, listDesignReviews, runDesignerReview } from './helios';

describe('design wiki API', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('lists design reviews and defaults missing items', async () => {
    const review = { id: 'r1', title: 'Review' };
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ items: [review] }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({}), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(listDesignReviews()).resolves.toEqual([review]);
    await expect(listDesignReviews()).resolves.toEqual([]);
    expect(fetchMock.mock.calls[0][0]).toBe(`${API_BASE}/design-reviews`);
  });

  it('throws when listing design reviews fails', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{}', { status: 500 })));

    await expect(listDesignReviews()).rejects.toThrow('Design reviews fetch failed: 500');
  });

  it('gets encoded design review history and defaults missing versions', async () => {
    const version = { version: 1, decision: 'Keep', rationale: 'Reason' };
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ versions: [version] }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({}), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(getDesignReviewHistory('review/id')).resolves.toEqual([version]);
    await expect(getDesignReviewHistory('review/id')).resolves.toEqual([]);
    expect(fetchMock.mock.calls[0][0]).toBe(`${API_BASE}/design-reviews/review%2Fid/history`);
  });

  it('throws when design review history fails', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{}', { status: 404 })));

    await expect(getDesignReviewHistory('r1')).rejects.toThrow('Design review history failed: 404');
  });

  it('runs the Designer review and defaults missing arrays', async () => {
    const response = {
      reviewed: 2,
      created: 1,
      updated: 1,
      skipped: 0,
      failed: 0,
      results: [{ screenshot_id: 's1' }],
      errors: [],
    };
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify(response), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    );
    vi.stubGlobal('fetch', fetchMock);

    await expect(runDesignerReview({ limit: 5, force: true })).resolves.toEqual(response);
    expect(fetchMock.mock.calls[0][0]).toBe(`${API_BASE}/designer/review`);
    expect(fetchMock.mock.calls[0][1]).toMatchObject({
      method: 'POST',
      body: JSON.stringify({ limit: 5, force: true }),
    });
    expect(fetchMock.mock.calls[0][1].headers).toMatchObject({
      'Content-Type': 'application/json',
    });

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response(JSON.stringify({ reviewed: 1 }), { status: 200 }))
    );
    await expect(runDesignerReview()).resolves.toEqual({
      reviewed: 1,
      created: 0,
      updated: 0,
      skipped: 0,
      failed: 0,
      results: [],
      errors: [],
    });
  });

  it('throws when the Designer review fails', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{}', { status: 502 })));

    await expect(runDesignerReview()).rejects.toThrow('Designer review run failed: 502');
  });
});
