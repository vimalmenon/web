import { describe, expect, expectTypeOf, it, vi } from 'vitest';
import {
  applySplitItems,
  fetchBackupHistory,
  fetchLeadsPerMonthSeries,
  fetchSplitPreview,
  fetchUsers,
  listBackupHistory,
  listSecrets,
  listUsers,
  submitAnswer,
  unwrapList,
  unwrapListResponse,
  unwrapSplitPreview,
  unwrapStoryState,
} from './api';
import type {
  AdminUser,
  AdminUserListResponse,
  BacklogListResponse,
  BackupHistoryItem,
  BackupHistoryListResponse,
  CaptureSourceStatusListResponse,
  ContentItemListResponse,
  InProgressItemListResponse,
  LeadListResponse,
  ListResponse,
  MessageListResponse,
  ProposedSplitItem,
  QAQuestionListResponse,
  RecentActivityListResponse,
  SecretMetadata,
  SplitApplyRequest,
  StoryFeatureStoriesListResponse,
  SubmitAnswerPayload,
  UxSuggestionListResponse,
} from './api';
import type {
  BacklogItem,
  CaptureSourceStatus,
  ContentItem,
  InProgressItem,
  QAQuestion,
  RecentActivityItem,
  StoryFeatureStory,
  UxSuggestion,
} from './helios';
import type { Lead, Message } from './types';

vi.mock('./helios', () => ({
  API_BASE: 'https://hestia.test',
  apiHeaders: vi.fn(async () => ({
    'Content-Type': 'application/json',
    Authorization: 'Bearer tok',
  })),
}));

describe('admin list response types', () => {
  it('exposes explicit *ListResponse interfaces with items arrays', () => {
    expectTypeOf<ListResponse<Lead>['items']>().toEqualTypeOf<Lead[]>();
    expectTypeOf<LeadListResponse['items']>().toEqualTypeOf<Lead[]>();
    expectTypeOf<MessageListResponse['items']>().toEqualTypeOf<Message[]>();
    expectTypeOf<BacklogListResponse['items']>().toEqualTypeOf<BacklogItem[]>();
    expectTypeOf<InProgressItemListResponse['items']>().toEqualTypeOf<InProgressItem[]>();
    expectTypeOf<RecentActivityListResponse['items']>().toEqualTypeOf<RecentActivityItem[]>();
    expectTypeOf<CaptureSourceStatusListResponse['items']>().toEqualTypeOf<CaptureSourceStatus[]>();
    expectTypeOf<UxSuggestionListResponse['items']>().toEqualTypeOf<UxSuggestion[]>();
    expectTypeOf<StoryFeatureStoriesListResponse['items']>().toEqualTypeOf<StoryFeatureStory[]>();
    expectTypeOf<QAQuestionListResponse['items']>().toEqualTypeOf<QAQuestion[]>();
    expectTypeOf<ContentItemListResponse['items']>().toEqualTypeOf<ContentItem[]>();
  });

  it('exposes unwrapped array return types for list clients', () => {
    expectTypeOf<ReturnType<typeof listBackupHistory>>().toEqualTypeOf<
      Promise<BackupHistoryItem[]>
    >();
    expectTypeOf<ReturnType<typeof listSecrets>>().toEqualTypeOf<Promise<SecretMetadata[]>>();
    expectTypeOf<ReturnType<typeof listUsers>>().toEqualTypeOf<Promise<AdminUser[]>>();
    expectTypeOf<ReturnType<typeof fetchLeadsPerMonthSeries>>().toEqualTypeOf<
      Promise<{ month: string; count: number }[]>
    >();
  });
});

describe('fetchLeadsPerMonthSeries', () => {
  const points = [{ month: '2026-12', count: 2 }];

  it.each([
    { label: 'top-level items array', payload: { items: points } },
    { label: 'nested items envelope fallback', payload: { items: { items: points } } },
    { label: 'leads_per_month envelope', payload: { leads_per_month: { items: points } } },
  ])('returns a plain array for $label', async ({ payload }) => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(Response.json(payload));
    vi.stubGlobal('fetch', fetchMock);
    try {
      await expect(fetchLeadsPerMonthSeries()).resolves.toEqual(points);
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

describe('unwrapListResponse', () => {
  it('unwraps list items, bare arrays, and invalid payloads safely', () => {
    const items = [1, 2];
    const bare = [3, 4];
    expect(unwrapList<number>({ items })).toBe(items);
    expect(unwrapList<number>(bare)).toBe(bare);
    expect(unwrapList<number>({ foo: 'bar' })).toEqual([]);
    expect(unwrapList<number>(null)).toEqual([]);
  });

  it('unwraps items from a list response', () => {
    const items = [{ id: 'one' }];
    expect(unwrapListResponse({ items })).toBe(items);
  });

  describe('unwrapStoryState', () => {
    const other = { identifier: 'COM-2', state: 'Blocked' };
    const story = { identifier: 'COM-1', state: 'Todo' };
    const items = [other, story];

    it('selects the matching story from an envelope or bare array', () => {
      expect(unwrapStoryState({ items }, 'COM-1')).toBe(story);
      expect(unwrapStoryState(items, 'COM-1')).toBe(story);
    });

    it('falls back to the first story when the identifier is not present', () => {
      expect(unwrapStoryState({ items }, 'COM-3')).toBe(other);
    });

    it('preserves a direct story whose items field is not an array', () => {
      const direct = { ...story, items: null };
      expect(unwrapStoryState(direct)).toBe(direct);
    });

    it.each([{ value: null }, { value: 'invalid' }, { value: { items: [] } }, { value: [[]] }])(
      'returns null for invalid input %j',
      ({ value }) => {
        expect(unwrapStoryState(value)).toBeNull();
      }
    );
  });

  describe('submitAnswer', () => {
    const story = { identifier: 'COM-1', state: 'Todo', blocked_questions: [] };
    const mockFetch = (value: unknown = story, status = 200) =>
      vi.fn<typeof fetch>(async () => Response.json(value, { status }));

    it('posts the selected option using authenticated headers', async () => {
      const fetchImpl = mockFetch();
      const result = await submitAnswer(
        'COM-1',
        'q-1',
        { option_id: ' opt-1 ', free_text: 'ignored' },
        fetchImpl
      );

      expect(fetchImpl).toHaveBeenCalledWith(
        'https://hestia.test/internal/stories/COM-1/questions/q-1/answer',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: 'Bearer tok' },
          body: JSON.stringify({ option_id: 'opt-1' }),
        }
      );
      expect(result).toEqual(story);
    });

    const freeTextCases: [SubmitAnswerPayload, string][] = [
      [{ free_text: ' Do the thing ' }, 'Do the thing'],
      [{ text: 'alias text' }, 'alias text'],
    ];

    it.each(freeTextCases)('posts free text from %j', async (payload, freeText) => {
      const fetchImpl = mockFetch();
      await submitAnswer('COM-1', 'q/1', payload, fetchImpl);

      expect(fetchImpl).toHaveBeenCalledWith(
        'https://hestia.test/internal/stories/COM-1/questions/q%2F1/answer',
        expect.objectContaining({ body: JSON.stringify({ free_text: freeText }) })
      );
    });

    it.each([{}, { option_id: ' ', text: ' ' }])(
      'rejects empty answers before fetching',
      async (payload) => {
        const fetchImpl = mockFetch();
        await expect(submitAnswer('COM-1', 'q-1', payload, fetchImpl)).rejects.toThrow(
          /option_id or free text/
        );
        expect(fetchImpl).not.toHaveBeenCalled();
      }
    );

    it('returns the refreshed story from a list response', async () => {
      const fetchImpl = mockFetch({ items: [{ identifier: 'COM-2', state: 'Blocked' }, story] });
      await expect(
        submitAnswer('COM-1', 'q-1', { option_id: 'opt-1' }, fetchImpl)
      ).resolves.toEqual(story);
    });

    it('defaults the state and identifier when the response omits them', async () => {
      const fetchImpl = mockFetch({ blocked_questions: [] });
      await expect(
        submitAnswer('COM-1', 'q-1', { option_id: 'opt-1' }, fetchImpl)
      ).resolves.toEqual(story);
    });

    it('rejects an empty story response', async () => {
      const fetchImpl = mockFetch({ items: [] });
      await expect(submitAnswer('COM-1', 'q-1', { option_id: 'opt-1' }, fetchImpl)).rejects.toThrow(
        'Story answer response was empty'
      );
    });

    it('reports a non-ok response status', async () => {
      const fetchImpl = mockFetch(null, 500);
      await expect(submitAnswer('COM-1', 'q-1', { option_id: 'opt-1' }, fetchImpl)).rejects.toThrow(
        'Story answer failed: 500'
      );
    });
  });

  it('returns a bare array unchanged', () => {
    const items = [{ id: 'one' }];
    expect(unwrapListResponse(items)).toBe(items);
  });

  it.each([
    { value: {} },
    { value: { items: [] } },
    { value: { items: undefined } },
    { value: { items: null } },
    { value: { items: 'not an array' } },
    { value: undefined },
    { value: null },
    { value: 'not an object' },
  ])('returns an empty array for $value', ({ value }) => {
    expect(unwrapListResponse(value)).toEqual([]);
  });
});

describe('split pass', () => {
  const proposed: ProposedSplitItem[] = [
    { title: 'Add preview', size: 'S', parent: 'COM-1', parent_group: 'Admin' },
    { title: 'Add apply', size: 'M', parent: 'COM-1', parent_group: 'Admin' },
  ];
  const mockFetch = (value: unknown, status = 200) =>
    vi.fn<typeof fetch>(async () => Response.json(value, { status }));

  it('exposes the snake_case proposal and apply request types', () => {
    expectTypeOf<ProposedSplitItem>().toEqualTypeOf<{
      title: string;
      size: string;
      parent: string;
      parent_group: string;
    }>();
    expectTypeOf<SplitApplyRequest['items']>().toEqualTypeOf<ProposedSplitItem[]>();
  });

  it('unwraps items, proposed items, and bare arrays, but not invalid envelopes', () => {
    expect(unwrapSplitPreview({ items: proposed })).toBe(proposed);
    expect(unwrapSplitPreview({ proposed })).toBe(proposed);
    expect(unwrapSplitPreview({ items: false, proposed })).toBe(proposed);
    expect(unwrapSplitPreview(proposed)).toBe(proposed);
    expect(unwrapSplitPreview({ items: [], proposed })).toEqual([]);
    expect(unwrapSplitPreview({ items: false, proposed: {} })).toEqual([]);
    expect(unwrapSplitPreview(null)).toEqual([]);
  });

  it.each([{ items: proposed }, { total: 1, split: 1, results: [], proposed }])(
    'posts an authenticated preview request and unwraps %j',
    async (payload) => {
      const fetchImpl = mockFetch(payload);

      await expect(fetchSplitPreview(fetchImpl)).resolves.toEqual(proposed);
      expect(fetchImpl).toHaveBeenCalledWith('https://hestia.test/internal/grooming/split', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer tok' },
      });
    }
  );

  it('returns an empty preview when the successful response is not JSON', async () => {
    const fetchImpl = vi.fn<typeof fetch>(async () => new Response('not JSON'));

    await expect(fetchSplitPreview(fetchImpl)).resolves.toEqual([]);
  });

  it('reports non-ok preview responses', async () => {
    await expect(fetchSplitPreview(mockFetch({}, 503))).rejects.toThrow(
      'Split preview failed: 503'
    );
  });

  it('posts only accepted items and returns the apply result', async () => {
    const accepted = proposed.slice(1);
    const result = { identifiers: ['COM-2'], created_count: 1 };
    const fetchImpl = mockFetch(result);

    await expect(applySplitItems(accepted, fetchImpl)).resolves.toEqual(result);
    expect(fetchImpl).toHaveBeenCalledWith('https://hestia.test/internal/grooming/split/apply', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer tok' },
      body: JSON.stringify({ items: accepted }),
    });
  });

  it('returns an empty object when the apply response is not a record', async () => {
    await expect(applySplitItems([], mockFetch([]))).resolves.toEqual({});
  });

  it('reports non-ok apply responses', async () => {
    await expect(applySplitItems(proposed, mockFetch({}, 422))).rejects.toThrow(
      'Split apply failed: 422'
    );
  });
});

describe('listBackupHistory', () => {
  it('unwraps .items from the backup history ListResponse', async () => {
    const items: BackupHistoryItem[] = [
      {
        id: 'backup-1',
        name: 'daily',
        status: 'success',
        created_at: '2026-01-01T00:00:00+00:00',
        updated_at: '2026-01-01T00:00:00+00:00',
      },
    ];
    const fetchImpl = vi.fn<typeof fetch>(async () =>
      Response.json({ items, total: 1 }, { status: 200 })
    );

    const result = await listBackupHistory(fetchImpl);

    expect(result).toEqual(items);
    expect(fetchImpl).toHaveBeenCalledWith('https://hestia.test/api/v1/backups', {
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer tok' },
    });
    expect(fetchBackupHistory).toBe(listBackupHistory);
  });

  it('returns [] for empty items so history is never blank', async () => {
    const payload: BackupHistoryListResponse = { items: [], total: 0 };
    const fetchImpl = vi.fn<typeof fetch>(async () => Response.json(payload, { status: 200 }));

    await expect(listBackupHistory(fetchImpl)).resolves.toEqual([]);
  });

  it('propagates non-ok responses', async () => {
    const fetchImpl = vi.fn<typeof fetch>(async () => Response.json({}, { status: 503 }));

    await expect(listBackupHistory(fetchImpl)).rejects.toThrow(
      'Failed to load backup history: 503'
    );
  });
});

describe('listUsers', () => {
  it('unwraps a mocked {items: [...]} response into an array', async () => {
    const users: AdminUser[] = [
      { id: 'user-1', email: 'alice@example.com', name: 'Alice' },
      { username: 'bob', email: 'bob@example.com', status: 'CONFIRMED' },
    ];
    const payload: AdminUserListResponse = { items: users, total: 2 };
    const fetchImpl = vi.fn<typeof fetch>(async () => Response.json(payload, { status: 200 }));

    const result = await listUsers(fetchImpl);

    expect(Array.isArray(result)).toBe(true);
    expect(result).toEqual(users);
    expect(fetchImpl).toHaveBeenCalledWith('https://hestia.test/admin/users', {
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer tok' },
    });
    expect(fetchUsers).toBe(listUsers);
  });

  it('returns [] when items is empty and propagates non-ok responses', async () => {
    const emptyFetch = vi.fn<typeof fetch>(async () =>
      Response.json({ items: [], total: 0 }, { status: 200 })
    );
    await expect(listUsers(emptyFetch)).resolves.toEqual([]);

    const failingFetch = vi.fn<typeof fetch>(async () => Response.json({}, { status: 403 }));
    await expect(listUsers(failingFetch)).rejects.toThrow('Failed to load users: 403');
  });
});
