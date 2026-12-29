import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  convertImprovements,
  createImprovement,
  deleteImprovement,
  getImprovement,
  getImprovements,
  improvementEvidence,
  improvementStatusKey,
  improvementStatusLabel,
  listImprovements,
  updateImprovementStatus,
} from './improvements';

afterEach(() => {
  vi.unstubAllGlobals();
});

const improvement = {
  id: 'imp-1',
  title: 'Improve tests',
  description: 'Add coverage',
  acceptance_criteria: 'Given X, When Y, Then Z',
  priority: 'high',
  category: 'Testing',
  scope: 'admin',
  evidence: 'Coverage is low',
  proposer: 'code-analyst',
  status: 'approved',
  story_id: null,
  epic_id: null,
  created_at: '2026-12-20T10:00:00Z',
  updated_at: '2026-12-20T10:00:00Z',
} as const;

describe('getImprovements', () => {
  it('requests the list endpoint with no filters by default', async () => {
    const fetchMock = vi.fn().mockResolvedValue(Response.json({ items: [], total: 0 }));
    vi.stubGlobal('fetch', fetchMock);
    await getImprovements();
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringMatching(/\/api\/v1\/improvements\?$/),
      expect.objectContaining({ headers: expect.any(Object) })
    );
  });

  it('serializes all supported filters and pagination params', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(Response.json({ items: [improvement], total: 1, limit: 20, offset: 0 }));
    vi.stubGlobal('fetch', fetchMock);
    const result = await getImprovements({
      status: ['approved', 'proposed'],
      proposer: 'code-analyst',
      priority: ['high'],
      category: 'Testing',
      scope: 'admin',
      sort: 'priority',
      order: 'asc',
      limit: 20,
      offset: 40,
    });
    expect(result.items).toHaveLength(1);
    const url = String(fetchMock.mock.calls[0][0]);
    expect(url).toContain('status=approved%2Cproposed');
    expect(url).toContain('proposer=code-analyst');
    expect(url).toContain('priority=high');
    expect(url).toContain('category=Testing');
    expect(url).toContain('scope=admin');
    expect(url).toContain('sort=priority');
    expect(url).toContain('order=asc');
    expect(url).toContain('limit=20');
    expect(url).toContain('offset=40');
  });

  it('throws on a non-OK response', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 502 })));
    await expect(getImprovements()).rejects.toThrow('Failed to fetch improvements: 502');
  });
});

describe('getImprovement', () => {
  it('fetches a single improvement by id', async () => {
    const fetchMock = vi.fn().mockResolvedValue(Response.json(improvement));
    vi.stubGlobal('fetch', fetchMock);
    const result = await getImprovement('imp-1');
    expect(result.id).toBe('imp-1');
    expect(String(fetchMock.mock.calls[0][0])).toMatch(/\/api\/v1\/improvements\/imp-1$/);
  });

  it('throws on a missing improvement', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 404 })));
    await expect(getImprovement('missing')).rejects.toThrow('Failed to fetch improvement: 404');
  });
});

describe('convertImprovements', () => {
  it('posts the conversion request body', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(Response.json({ epic_id: 'epic-1', story_ids: ['COM-1'] }));
    vi.stubGlobal('fetch', fetchMock);
    const result = await convertImprovements({ improvement_ids: ['imp-1'], create_epic: true });
    expect(result).toEqual({ epic_id: 'epic-1', story_ids: ['COM-1'] });
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringMatching(/\/api\/v1\/improvements\/convert$/),
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ improvement_ids: ['imp-1'], create_epic: true }),
      })
    );
  });

  it('throws when conversion fails', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 500 })));
    await expect(
      convertImprovements({ improvement_ids: ['imp-1'], create_epic: false })
    ).rejects.toThrow('Failed to convert improvements: 500');
  });
});

describe('updateImprovementStatus', () => {
  it('PATCHes the improvement with the new status', async () => {
    const updated = { ...improvement, status: 'rejected' };
    const fetchMock = vi.fn().mockResolvedValue(Response.json(updated));
    vi.stubGlobal('fetch', fetchMock);
    const result = await updateImprovementStatus('imp-1', 'rejected');
    expect(result.status).toBe('rejected');
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringMatching(/\/api\/v1\/improvements\/imp-1$/),
      expect.objectContaining({ method: 'PATCH', body: JSON.stringify({ status: 'rejected' }) })
    );
  });

  it('throws when the status update fails', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 500 })));
    await expect(updateImprovementStatus('imp-1', 'approved')).rejects.toThrow(
      'Failed to update improvement: 500'
    );
  });
});

describe('deleteImprovement', () => {
  it('sends DELETE to the standardized endpoint', async () => {
    const fetchMock = vi.fn().mockResolvedValue(Response.json({ id: 'imp-1', deleted: true }));
    vi.stubGlobal('fetch', fetchMock);
    await deleteImprovement('imp-1');
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringMatching(/\/api\/v1\/improvements\/imp-1$/),
      expect.objectContaining({ method: 'DELETE' })
    );
  });

  it('throws when delete fails', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 404 })));
    await expect(deleteImprovement('missing')).rejects.toThrow('Failed to delete improvement: 404');
  });
});

describe('listImprovements', () => {
  it('aliases the standardized list client', async () => {
    const fetchMock = vi.fn().mockResolvedValue(Response.json({ items: [], total: 0 }));
    vi.stubGlobal('fetch', fetchMock);
    await listImprovements({ proposer: 'code-analyst', category: 'Testing' });
    const url = String(fetchMock.mock.calls[0][0]);
    expect(url).toContain('proposer=code-analyst');
    expect(url).toContain('category=Testing');
  });
});

describe('improvement helpers', () => {
  it('maps statuses and evidence', () => {
    expect(improvementStatusLabel('proposed')).toBe('Proposed');
    expect(improvementStatusLabel('CONVERTED')).toBe('Converted');
    expect(improvementStatusKey('unknown')).toBe('proposed');
    expect(improvementEvidence(improvement)).toEqual(['Coverage is low']);
    expect(improvementEvidence({ ...improvement, evidence: 'https://a https://b' })).toEqual([
      'https://a',
      'https://b',
    ]);
  });
});

describe('createImprovement', () => {
  it('posts the improvement proposal body and returns the created record', async () => {
    const fetchMock = vi.fn().mockResolvedValue(Response.json(improvement));
    vi.stubGlobal('fetch', fetchMock);
    const input = {
      title: 'Improve tests',
      description: 'Add coverage',
      acceptance_criteria: 'Given X, When Y, Then Z',
      priority: 'high' as const,
      category: 'New Category',
      scope: 'admin' as const,
      evidence: 'Coverage is low',
      proposer: 'admin',
    };
    const result = await createImprovement(input);
    expect(result.id).toBe('imp-1');
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringMatching(/\/api\/v1\/improvements$/),
      expect.objectContaining({ method: 'POST', body: JSON.stringify(input) })
    );
  });

  it('throws when the create request fails', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 422 })));
    await expect(
      createImprovement({
        title: 'Improve tests',
        description: 'Add coverage',
        acceptance_criteria: 'Given X',
        priority: 'medium',
        category: 'Testing',
        scope: 'home',
        evidence: 'Because',
        proposer: 'admin',
      })
    ).rejects.toThrow('Failed to create improvement: 422');
  });
});
