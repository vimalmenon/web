import { describe, expect, expectTypeOf, it } from 'vitest';
import { unwrapListResponse } from './api';
import type {
  BacklogListResponse,
  CaptureSourceStatusListResponse,
  ContentItemListResponse,
  InProgressItemListResponse,
  LeadListResponse,
  ListResponse,
  MessageListResponse,
  QAQuestionListResponse,
  RecentActivityListResponse,
  StoryFeatureStoriesListResponse,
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
});

describe('unwrapListResponse', () => {
  it('unwraps items from a list response', () => {
    const items = [{ id: 'one' }];
    expect(unwrapListResponse({ items })).toBe(items);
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
