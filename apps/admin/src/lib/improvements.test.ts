import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  createImprovement,
  deleteImprovement,
  getImprovement,
  listImprovements,
  updateImprovement,
  type Improvement,
  type ImprovementListResponse,
} from './improvements';

// Mock the helios module to control API_BASE and apiHeaders
vi.mock('./helios', () => ({
  API_BASE: 'http://localhost:8000',
  apiHeaders: vi.fn().mockResolvedValue({
    'Content-Type': 'application/json',
    Authorization: 'Bearer test-token',
  }),
}));

const mockImprovement: Improvement = {
  id: 'test-id-123',
  title: 'Test Improvement',
  description: 'A test improvement',
  acceptance_criteria: 'Given X, When Y, Then Z',
  priority: 'high',
  category: 'testing',
  scope: 'admin',
  evidence: 'Test evidence',
  proposer: 'code-analyst',
  status: 'proposed',
  story_id: null,
  epic_id: null,
  created_at: '2026-12-26T00:00:00Z',
  updated_at: '2026-12-26T00:00:00Z',
};

describe('improvements API client', () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  describe('listImprovements', () => {
    it('calls the list endpoint with no filters', async () => {
      const mockResponse: ImprovementListResponse = {
        items: [mockImprovement],
        total: 1,
        limit: 20,
        offset: 0,
      };
      fetchMock.mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      });

      const result = await listImprovements();

      expect(fetchMock).toHaveBeenCalledWith(
        'http://localhost:8000/api/v1/improvements',
        expect.objectContaining({
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            Authorization: 'Bearer test-token',
          },
        })
      );
      expect(result).toEqual(mockResponse);
    });

    it('includes all filter parameters in the query string', async () => {
      const mockResponse: ImprovementListResponse = {
        items: [],
        total: 0,
        limit: 10,
        offset: 5,
      };
      fetchMock.mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      });

      await listImprovements({
        status: ['proposed', 'approved'],
        proposer: 'code-analyst',
        priority: ['high', 'medium'],
        category: 'testing',
        scope: 'admin',
        sort: 'priority',
        order: 'asc',
        limit: 10,
        offset: 5,
      });

      const calledUrl = fetchMock.mock.calls[0][0];
      expect(calledUrl).toContain('status=proposed%2Capproved');
      expect(calledUrl).toContain('proposer=code-analyst');
      expect(calledUrl).toContain('priority=high%2Cmedium');
      expect(calledUrl).toContain('category=testing');
      expect(calledUrl).toContain('scope=admin');
      expect(calledUrl).toContain('sort=priority');
      expect(calledUrl).toContain('order=asc');
      expect(calledUrl).toContain('limit=10');
      expect(calledUrl).toContain('offset=5');
    });

    it('throws on non-OK response', async () => {
      fetchMock.mockResolvedValueOnce({
        ok: false,
        status: 500,
      });

      await expect(listImprovements()).rejects.toThrow('Failed to list improvements: 500');
    });
  });

  describe('getImprovement', () => {
    it('fetches a single improvement by ID', async () => {
      fetchMock.mockResolvedValueOnce({
        ok: true,
        json: async () => mockImprovement,
      });

      const result = await getImprovement('test-id-123');

      expect(fetchMock).toHaveBeenCalledWith(
        'http://localhost:8000/api/v1/improvements/test-id-123',
        expect.objectContaining({ method: 'GET' })
      );
      expect(result).toEqual(mockImprovement);
    });

    it('throws on 404', async () => {
      fetchMock.mockResolvedValueOnce({
        ok: false,
        status: 404,
      });

      await expect(getImprovement('missing-id')).rejects.toThrow('Failed to get improvement: 404');
    });
  });

  describe('createImprovement', () => {
    it('POSTs the improvement data', async () => {
      fetchMock.mockResolvedValueOnce({
        ok: true,
        json: async () => mockImprovement,
      });

      const data = {
        title: 'Test Improvement',
        description: 'A test improvement',
        acceptance_criteria: 'Given X, When Y, Then Z',
        priority: 'high' as const,
        category: 'testing',
        scope: 'admin' as const,
        evidence: 'Test evidence',
        proposer: 'code-analyst',
      };

      const result = await createImprovement(data);

      expect(fetchMock).toHaveBeenCalledWith(
        'http://localhost:8000/api/v1/improvements',
        expect.objectContaining({
          method: 'POST',
          body: JSON.stringify(data),
        })
      );
      expect(result).toEqual(mockImprovement);
    });

    it('throws on non-OK response', async () => {
      fetchMock.mockResolvedValueOnce({
        ok: false,
        status: 400,
      });

      await expect(
        createImprovement({
          title: '',
          description: '',
          acceptance_criteria: '',
          priority: 'high',
          category: '',
          scope: 'admin',
          evidence: '',
          proposer: '',
        })
      ).rejects.toThrow('Failed to create improvement: 400');
    });
  });

  describe('updateImprovement', () => {
    it('PATCHes the improvement with update data', async () => {
      const updated = { ...mockImprovement, status: 'approved' as const };
      fetchMock.mockResolvedValueOnce({
        ok: true,
        json: async () => updated,
      });

      const result = await updateImprovement('test-id-123', { status: 'approved' });

      expect(fetchMock).toHaveBeenCalledWith(
        'http://localhost:8000/api/v1/improvements/test-id-123',
        expect.objectContaining({
          method: 'PATCH',
          body: JSON.stringify({ status: 'approved' }),
        })
      );
      expect(result.status).toBe('approved');
    });

    it('throws on 404', async () => {
      fetchMock.mockResolvedValueOnce({
        ok: false,
        status: 404,
      });

      await expect(updateImprovement('missing-id', { status: 'approved' })).rejects.toThrow(
        'Failed to update improvement: 404'
      );
    });
  });

  describe('deleteImprovement', () => {
    it('DELETEs the improvement', async () => {
      fetchMock.mockResolvedValueOnce({
        ok: true,
      });

      await deleteImprovement('test-id-123');

      expect(fetchMock).toHaveBeenCalledWith(
        'http://localhost:8000/api/v1/improvements/test-id-123',
        expect.objectContaining({ method: 'DELETE' })
      );
    });

    it('throws on 404', async () => {
      fetchMock.mockResolvedValueOnce({
        ok: false,
        status: 404,
      });

      await expect(deleteImprovement('missing-id')).rejects.toThrow(
        'Failed to delete improvement: 404'
      );
    });
  });
});
