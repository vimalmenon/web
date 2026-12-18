/** Typed response envelopes for admin list endpoints. */
import { API_BASE, apiHeaders } from './helios';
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

export interface SubmitAnswerPayload {
  option_id?: string;
  free_text?: string;
  /** Alias accepted for callers using `text` for the free-text answer. */
  text?: string;
}

export interface StoryAnswerState {
  identifier?: string;
  state?: string;
  blocked_questions?: unknown[];
  [key: string]: unknown;
}

export interface SubmitAnswerResult extends StoryAnswerState {
  identifier: string;
  state: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/** Unwrap a FastAPI *ListResponse `{ items: T[] }` (or a bare array) into a plain array. */
export function unwrapListResponse<T>(value: unknown): T[] {
  if (Array.isArray(value)) return value as T[];
  if (isRecord(value) && Array.isArray(value.items)) return value.items as T[];
  return [];
}

/** Unwrap a story-state response that may be wrapped in a *ListResponse `{items:[...]}` shape. */
export function unwrapStoryState(value: unknown, identifier?: string): StoryAnswerState | null {
  if (Array.isArray(value)) {
    const match = value.find(
      (item) => isRecord(item) && (identifier === undefined || item.identifier === identifier)
    );
    const chosen: unknown = match ?? value[0];
    return isRecord(chosen) ? chosen : null;
  }
  if (isRecord(value) && Array.isArray(value.items)) {
    return unwrapStoryState(value.items, identifier);
  }
  return isRecord(value) ? value : null;
}

/** Submit an answer to a blocked story question and return the refreshed story state. */
export async function submitAnswer(
  identifier: string,
  questionId: string,
  payload: SubmitAnswerPayload,
  fetchImpl: typeof fetch = fetch
): Promise<SubmitAnswerResult> {
  const optionId = payload.option_id?.trim();
  const freeText = (payload.free_text ?? payload.text)?.trim();
  if (!optionId && !freeText) {
    throw new Error('submitAnswer requires option_id or free text');
  }

  const body = optionId ? { option_id: optionId } : { free_text: freeText };
  const resp = await fetchImpl(
    `${API_BASE}/internal/stories/${encodeURIComponent(identifier)}/questions/${encodeURIComponent(questionId)}/answer`,
    {
      method: 'POST',
      headers: await apiHeaders(),
      body: JSON.stringify(body),
    }
  );
  if (!resp.ok) throw new Error(`Story answer failed: ${resp.status}`);

  const raw: unknown = await resp.json();
  const refreshed = unwrapStoryState(raw, identifier);
  if (!refreshed) throw new Error('Story answer response was empty');
  return {
    ...refreshed,
    identifier: typeof refreshed.identifier === 'string' ? refreshed.identifier : identifier,
    state: typeof refreshed.state === 'string' ? refreshed.state : 'Todo',
  };
}
export interface BackupHistoryItem {
  id?: string;
  name: string;
  schedule?: string | null;
  status?: string;
  healthy?: boolean;
  created_at?: string | null;
  updated_at?: string | null;
  [key: string]: unknown;
}

export interface BackupHistoryListResponse {
  items: BackupHistoryItem[];
  total?: number;
}

/** Fetch backup history and unwrap the FastAPI `{ items: [...] }` list response. */
export async function listBackupHistory(
  fetchImpl: typeof fetch = fetch
): Promise<BackupHistoryItem[]> {
  const resp = await fetchImpl(`${API_BASE}/api/v1/backups`, {
    headers: await apiHeaders(),
  });
  if (!resp.ok) {
    throw new Error(`Failed to load backup history: ${resp.status}`);
  }
  return unwrapListResponse<BackupHistoryItem>(await resp.json());
}

/** Alias for {@link listBackupHistory}. */
export const fetchBackupHistory = listBackupHistory;
