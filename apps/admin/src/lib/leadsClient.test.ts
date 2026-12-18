import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiHeaders } from './helios';
import {
  fetchLeadStageCounts,
  fetchStageCounts,
  getLeadStageCounts,
  LeadsApiError,
  LeadsClientError,
  moveLeadStage,
  patchLeadStage,
  updateLeadStage,
  updateLeadStageClient,
} from './leadsClient';

vi.mock('./helios', () => ({
  API_BASE: 'http://x',
  apiHeaders: vi.fn().mockResolvedValue({}),
}));

const counts = [
  { stage: 'discovery', count: 2 },
  { stage: 'contacted', count: 3 },
];
const lead = { id: 'lead-1', state: 'contacted' };

function mockResponse(body: unknown, status = 200) {
  vi.mocked(fetch).mockResolvedValueOnce(new Response(JSON.stringify(body), { status }));
}

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn());
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('getLeadStageCounts', () => {
  it('GETs stage counts and unwraps a list response', async () => {
    mockResponse({ items: counts });

    await expect(getLeadStageCounts()).resolves.toEqual(counts);
    expect(fetch).toHaveBeenCalledWith('http://x/leads/stage-count', { headers: {} });
    expect(fetchLeadStageCounts).toBe(getLeadStageCounts);
  });

  it('supports a counts map', async () => {
    mockResponse({ counts: { discovery: 2, contacted: 3 }, total: 5 });

    await expect(getLeadStageCounts()).resolves.toEqual(counts);
  });

  it('keeps only valid stage counts from a bare array', async () => {
    mockResponse([...counts, null, { stage: 'invalid', count: '1' }, { count: 1 }]);

    await expect(getLeadStageCounts()).resolves.toEqual(counts);
  });

  it('returns an empty array for an unknown shape', async () => {
    mockResponse({ total: 5 });

    await expect(getLeadStageCounts()).resolves.toEqual([]);
  });

  it('throws a typed error with the upstream detail', async () => {
    mockResponse({ detail: 'upstream down' }, 503);

    const result = getLeadStageCounts();
    await expect(result).rejects.toBeInstanceOf(LeadsClientError);
    await expect(result).rejects.toMatchObject({
      name: 'LeadsClientError',
      status: 503,
      message: expect.stringContaining('upstream down'),
    });
    expect(LeadsApiError).toBe(LeadsClientError);
  });
});

describe('patchLeadStage', () => {
  it('PATCHes the stage as JSON and unwraps the first lead from items', async () => {
    vi.mocked(apiHeaders).mockImplementationOnce(async (extra) => ({ ...extra }));
    mockResponse({ items: [lead] });

    await expect(patchLeadStage('lead-1', 'contacted')).resolves.toEqual(lead);
    expect(fetch).toHaveBeenCalledWith('http://x/leads/lead-1', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ stage: 'contacted' }),
    });
    expect(updateLeadStage).toBe(patchLeadStage);
    expect(updateLeadStageClient).toBe(patchLeadStage);
  });

  it.each([[lead], [{ lead }], [[lead]]])('unwraps a lead from %j', async (payload) => {
    mockResponse(payload);

    await expect(patchLeadStage('lead/1', 'contacted')).resolves.toEqual(lead);
    expect(fetch).toHaveBeenCalledWith('http://x/leads/lead%2F1', expect.anything());
  });

  it('throws a typed error for an empty list response', async () => {
    mockResponse({ items: [] });

    await expect(patchLeadStage('lead-1', 'contacted')).rejects.toBeInstanceOf(LeadsClientError);
  });

  it('throws a typed error for a rejected patch', async () => {
    mockResponse({ detail: { message: 'invalid stage' } }, 422);

    const result = patchLeadStage('lead-1', 'invalid');
    await expect(result).rejects.toBeInstanceOf(LeadsClientError);
    await expect(result).rejects.toMatchObject({ status: 422, message: 'invalid stage' });
  });
});

describe('fetchStageCounts', () => {
  it('GETs stage counts and unwraps items', async () => {
    const items = [
      { stage: 'discovery', count: 2 },
      { stage: 'qualified', count: 1 },
    ];
    mockResponse({ items });

    await expect(fetchStageCounts()).resolves.toEqual(items);
    expect(fetch).toHaveBeenCalledWith('http://x/leads/stage-count', { headers: {} });
  });

  it('propagates a typed error from a failed request', async () => {
    mockResponse({ detail: 'upstream down' }, 503);

    await expect(fetchStageCounts()).rejects.toBeInstanceOf(LeadsClientError);
  });
});

describe('moveLeadStage', () => {
  it('PATCHes the stage as JSON and unwraps the lead from items', async () => {
    vi.mocked(apiHeaders).mockImplementationOnce(async (extra) => ({ ...extra }));
    const qualifiedLead = { id: 'lead-1', state: 'qualified' };
    mockResponse({ items: [qualifiedLead] });

    await expect(moveLeadStage('lead-1', 'qualified')).resolves.toEqual(qualifiedLead);
    expect(fetch).toHaveBeenCalledWith('http://x/leads/lead-1', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ stage: 'qualified' }),
    });
  });

  it('propagates a typed error from a rejected patch', async () => {
    mockResponse({ detail: { message: 'invalid stage' } }, 422);

    await expect(moveLeadStage('lead-1', 'invalid')).rejects.toBeInstanceOf(LeadsClientError);
  });
});
