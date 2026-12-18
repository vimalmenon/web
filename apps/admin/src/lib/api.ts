/** Typed response envelopes for admin list endpoints. */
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

/** Generic envelope for admin list endpoints that wrap results in an `items` array. */
export interface ListResponse<T> {
  items: T[];
}

export interface MessageListResponse {
  items: Message[];
}

export interface LeadListResponse {
  items: Lead[];
}

export interface BacklogListResponse {
  items: BacklogItem[];
}

export interface InProgressItemListResponse {
  items: InProgressItem[];
}

export interface RecentActivityListResponse {
  items: RecentActivityItem[];
}

export interface CaptureSourceStatusListResponse {
  items: CaptureSourceStatus[];
}

export interface UxSuggestionListResponse {
  items: UxSuggestion[];
}

export interface StoryFeatureStoriesListResponse {
  items: StoryFeatureStory[];
}

export interface QAQuestionListResponse {
  items: QAQuestion[];
}

export interface ContentItemListResponse {
  items: ContentItem[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object';
}

/** Unwrap a FastAPI *ListResponse `{ items: T[] }` (or a bare array) into a plain array. */
export function unwrapListResponse<T>(value: unknown): T[] {
  if (Array.isArray(value)) return value as T[];
  if (isRecord(value) && Array.isArray(value.items)) return value.items as T[];
  return [];
}
