import { afterEach, describe, expect, it, vi } from 'vitest';
import { listQaGaps, scanQaGaps, triageQaGap, type QaGap } from './qaGaps';

const gap: QaGap = {
  id: 'gap-1',
  fingerprint: 'fp',
  category: 'untested_edge_case',
  severity: 'medium',
  title: 'Untested edge',
  description: 'desc',
  evidence: 'ev',
  subject_type: 'story',
  subject_id: 'COM-1',
  source: 'qa-scanner',
  status: 'open',
  triage_note: '',
  triaged_by: '',
  triaged_at: null,
  first_seen_at: '2026-12-26T00:00:00+00:00',
  last_seen_at: '2026-12-26T00:00:00+00:00',
  seen_count: 1,
  created_at: '2026-12-26T00:00:00+00:00',
  updated_at: '2026-12-26T00:00:00+00:00',
  history: [],
};

afterEach(() => vi.restoreAllMocks());

describe('qaGaps API', () => {
  it('lists gaps with query filters and unwraps items', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      statusText: 'OK',
      json: async () => ({ items: [gap], total: 1 }),
    });
    const items = await listQaGaps(
      { category: 'untested_edge_case', status: 'open', limit: 50, offset: 5 },
      fetchMock as unknown as typeof fetch
    );
    expect(items).toEqual([gap]);
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining(
        '/api/v1/qa/gaps?category=untested_edge_case&status=open&limit=50&offset=5'
      ),
      expect.objectContaining({ method: 'GET' })
    );
  });

  it('scans gaps', async () => {
    const scan = {
      scanned_at: 'now',
      created: 1,
      updated: 0,
      suppressed: 0,
      total: 1,
      by_category: {},
      errors: [],
      items: [gap],
    };
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      statusText: 'OK',
      json: async () => scan,
    });
    await expect(scanQaGaps(fetchMock as unknown as typeof fetch)).resolves.toEqual(scan);
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/api/v1/qa/gaps/scan'),
      expect.objectContaining({ method: 'POST' })
    );
  });

  it('triages a gap with action, note and actor', async () => {
    const updated = { ...gap, status: 'accepted' as const, triage_note: 'ok' };
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      statusText: 'OK',
      json: async () => updated,
    });
    const result = await triageQaGap('gap-1', 'accept', 'ok', fetchMock as unknown as typeof fetch);
    expect(result).toEqual(updated);
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/api/v1/qa/gaps/gap-1/triage'),
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ action: 'accept', note: 'ok', actor: 'product-owner' }),
      })
    );
  });

  it('surfaces API error detail', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      status: 400,
      statusText: 'Bad Request',
      text: async () => JSON.stringify({ detail: 'dismissing a gap requires a note' }),
    });
    await expect(
      triageQaGap('gap-1', 'dismiss', '', fetchMock as unknown as typeof fetch)
    ).rejects.toThrow('dismissing a gap requires a note');
  });
});
