import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('aws-amplify/auth', () => ({ fetchAuthSession: vi.fn() }));

import { suggestNext } from './helios';

describe('suggestNext', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('returns pick reasoning and truncation metadata and preserves the backlog entries', async () => {
    const story = { identifier: 'COM-1', title: 'T', priority: 2, epic: 'COM-9', agent: null };
    const response = {
      recommendation: 'Pick COM-1',
      backlog: [story],
      focus_mapped: true,
      backlog_truncated: true,
      total_available: 22,
      pick_reason:
        'Only unstarted Ready story; weighted by profile allocation; no sequencing conflict',
      allocation_weighted: true,
      ready_only: true,
      sequencing_conflict: false,
    };
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response(JSON.stringify(response), { status: 200 }))
    );

    const result = await suggestNext();

    expect(result.backlog_truncated).toBe(true);
    expect(result.total_available).toBe(22);
    expect(result.recommendation).toBe('Pick COM-1');
    expect(result.focus_mapped).toBe(true);
    expect(result.backlog).toEqual([story]);
    expect(result.pick_reason).toBe(response.pick_reason);
    expect(result.allocation_weighted).toBe(true);
    expect(result.ready_only).toBe(true);
    expect(result.sequencing_conflict).toBe(false);
  });

  it('returns an empty backlog with undefined metadata when the fields are omitted', async () => {
    const response = { recommendation: 'none', backlog: [], focus_mapped: true };
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response(JSON.stringify(response), { status: 200 }))
    );

    const result = await suggestNext();

    expect(result.backlog).toEqual([]);
    expect(result.backlog_truncated).toBe(undefined);
    expect(result.total_available).toBe(undefined);
  });

  it('rejects on a non-2xx response', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{}', { status: 500 })));

    await expect(suggestNext()).rejects.toThrow('Suggest-next failed: 500');
  });
});
