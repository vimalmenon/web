import { afterEach, describe, expect, it, vi } from 'vitest';
import { API_BASE } from './helios';
import {
  getImprovement,
  improvementEpicId,
  improvementEvidence,
  improvementStoryId,
  normalizeImprovementStatus,
  updateImprovementStatus,
  type Improvement,
} from './improvements';

vi.mock('aws-amplify/auth', () => ({
  fetchAuthSession: vi.fn().mockResolvedValue({ tokens: null }),
}));

const improvement: Improvement = {
  id: 'imp-1',
  title: 'Test coverage',
  description: 'Add tests',
  acceptance_criteria: 'Tests pass',
  priority: 2,
  category: 'Code Quality',
  scope: 'Backend',
  evidence: ['https://github.com/vimalmenon/web/pull/123'],
  proposer: 'Code Analyst',
  status: 'Proposed',
  created_at: '2026-12-20T10:00:00Z',
  updated_at: '2026-12-20T10:00:00Z',
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe('improvements API', () => {
  it('GETs /api/v1/improvements/:id and returns the improvement', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(new Response(JSON.stringify(improvement), { status: 200 }));

    await expect(getImprovement('imp-1')).resolves.toEqual(improvement);
    expect(fetchMock).toHaveBeenCalledWith(
      `${API_BASE}/api/v1/improvements/imp-1`,
      expect.objectContaining({ headers: expect.any(Object) })
    );
  });

  it('returns null for a 404', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('', { status: 404 }));
    await expect(getImprovement('missing')).resolves.toBeNull();
  });

  it('throws for a non-ok response', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('', { status: 500 }));
    await expect(getImprovement('imp-1')).rejects.toThrow('Failed to load improvement: 500');
  });

  it('PATCHes /api/v1/improvements/:id with the new status', async () => {
    const updated = { ...improvement, status: 'Approved' };
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(new Response(JSON.stringify(updated), { status: 200 }));

    await expect(updateImprovementStatus('imp-1', 'Approved')).resolves.toEqual(updated);
    expect(fetchMock).toHaveBeenCalledWith(
      `${API_BASE}/api/v1/improvements/imp-1`,
      expect.objectContaining({
        method: 'PATCH',
        body: JSON.stringify({ status: 'Approved' }),
      })
    );
  });

  it('normalizes statuses, evidence and converted ids', () => {
    expect(normalizeImprovementStatus('proposed')).toBe('Proposed');
    expect(normalizeImprovementStatus('CONVERTED')).toBe('Converted');
    expect(normalizeImprovementStatus('unknown')).toBe('Proposed');
    expect(improvementEvidence({ ...improvement, evidence: 'https://example.com' })).toEqual([
      'https://example.com',
    ]);
    expect(improvementEvidence({ ...improvement, evidence: null })).toEqual([]);
    expect(improvementStoryId({ ...improvement, storyId: 'COM-2' })).toBe('COM-2');
    expect(improvementEpicId({ ...improvement, converted_epic_id: 'COM-9' })).toBe('COM-9');
  });
});
