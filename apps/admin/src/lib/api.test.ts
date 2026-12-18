import { describe, expectTypeOf, it } from 'vitest';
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
