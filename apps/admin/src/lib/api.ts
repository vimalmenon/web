/** Typed response envelopes for admin list endpoints. */
import { API_BASE, apiHeaders, getAnalytics } from './helios';
import type {
  AnalyticsSummary,
  BacklogItem,
  CaptureSourceStatus,
  ContentItem,
  InProgressItem,
  MonthlyLeadCount,
  QAQuestion,
  RecentActivityItem,
  StoryFeatureStory,
  UxSuggestion,
} from './helios';
import { STORY_STATE } from './po';
import type { Lead, Message } from './types';

export type { AnalyticsResponse, AnalyticsSummary, MonthlyLeadCount } from './helios';

/** Generic envelope for admin list endpoints that wrap results in an `items` array. */
export interface ListResponse<T> {
  items: T[];
}

/** Unwrap a FastAPI `{ items: T[] }` (or bare array) list response into its typed array. */
export function unwrapList<T>(response: ListResponse<T>): T[];
export function unwrapList<T = unknown>(response: unknown): T[];
export function unwrapList<T>(response: unknown): T[] {
  return unwrapListResponse<T>(response);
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

export interface AnalyticsListResponse {
  items: MonthlyLeadCount[];
}

export async function fetchAnalytics(): Promise<AnalyticsSummary> {
  return getAnalytics();
}

export interface AnalyticsSeriesPoint {
  label: string;
  value: number;
}

export type ResponseTimeSeriesPoint = AnalyticsSeriesPoint;
export type PortfolioValueSeriesPoint = AnalyticsSeriesPoint;

async function fetchAnalyticsBody(): Promise<Record<string, unknown>> {
  const resp = await fetch(`${API_BASE}/api/v1/analytics`, {
    method: 'GET',
    headers: await apiHeaders(),
  });
  if (!resp.ok) throw new Error(`Analytics request failed: ${resp.status}`);
  const data: unknown = await resp.json().catch(() => ({}));
  return isRecord(data) ? data : {};
}

function unwrapAnalyticsItems(value: unknown): unknown[] {
  return unwrapList<unknown>(value);
}

function finiteAnalyticsNumber(value: unknown): number | null {
  if (typeof value === 'string' && value.trim() !== '') value = Number(value);
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function parseMonthlyLeadCount(item: unknown): MonthlyLeadCount | null {
  if (!isRecord(item)) return null;
  const month = [item.month, item.label, item.period].find((label) => typeof label === 'string');
  const count = finiteAnalyticsNumber(item.count) ?? finiteAnalyticsNumber(item.value);
  return month !== undefined && count !== null ? { month, count } : null;
}

function parseAnalyticsPoint(item: unknown, fallbackLabel: string): AnalyticsSeriesPoint | null {
  if (typeof item === 'number' && Number.isFinite(item)) return { label: '', value: item };
  if (!isRecord(item)) return null;
  const label = [item.label, item.month, item.period, item.date, item.name].find(
    (candidate) => typeof candidate === 'string'
  );
  const value =
    finiteAnalyticsNumber(item.value) ??
    finiteAnalyticsNumber(item.count) ??
    finiteAnalyticsNumber(item.response_time_ms) ??
    finiteAnalyticsNumber(item.portfolio_value) ??
    finiteAnalyticsNumber(item.amount);
  return value !== null ? { label: label ?? fallbackLabel, value } : null;
}

function parseAnalyticsSeries(value: unknown, fallbackLabel: string): AnalyticsSeriesPoint[] {
  if (typeof value === 'number' && Number.isFinite(value)) return [{ label: fallbackLabel, value }];
  return unwrapAnalyticsItems(value).flatMap(
    (item) => parseAnalyticsPoint(item, fallbackLabel) ?? []
  );
}

export async function fetchLeadsPerMonthSeries(): Promise<MonthlyLeadCount[]> {
  const body = await fetchAnalyticsBody();
  const { items } = body;
  return unwrapAnalyticsItems(body.leads_per_month ?? (isRecord(items) ? items : body)).flatMap(
    (item) => parseMonthlyLeadCount(item) ?? []
  );
}

export const fetchLeadsPerMonth = fetchLeadsPerMonthSeries;

export async function fetchResponseTimeSeries(): Promise<ResponseTimeSeriesPoint[]> {
  const body = await fetchAnalyticsBody();
  return parseAnalyticsSeries(
    body.response_time_series ?? body.response_time ?? body.response_time_ms,
    'response_time_ms'
  );
}

export const fetchResponseTime = fetchResponseTimeSeries;

export async function fetchPortfolioValueSeries(): Promise<PortfolioValueSeriesPoint[]> {
  const body = await fetchAnalyticsBody();
  return parseAnalyticsSeries(
    body.portfolio_value_series ?? body.portfolio_value ?? body.portfolio,
    'portfolio_value'
  );
}

export const fetchPortfolioValue = fetchPortfolioValueSeries;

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

export interface ProposedSplitItem {
  title: string;
  size: string;
  parent: string;
  parent_group: string;
}

export type SplitProposalItem = ProposedSplitItem;

export interface SplitPreviewResponse {
  proposed?: ProposedSplitItem[];
  items?: ProposedSplitItem[];
  total?: number;
  split?: number;
  results?: unknown[];
  error?: string;
}

export type SplitPassResponse = SplitPreviewResponse;

export interface SplitApplyRequest {
  items: ProposedSplitItem[];
}

export interface SplitApplyResponse {
  created?: unknown[];
  identifiers?: string[];
  created_count?: number;
  skipped?: unknown[];
  [key: string]: unknown;
}

export function unwrapSplitPreview(value: unknown): ProposedSplitItem[] {
  if (isRecord(value)) {
    const { items, proposed } = value;
    if (!Array.isArray(items) && Array.isArray(proposed)) {
      return unwrapList<ProposedSplitItem>(proposed);
    }
  }
  return unwrapList<ProposedSplitItem>(value);
}

export async function fetchSplitPreview(
  fetchImpl: typeof fetch = fetch
): Promise<ProposedSplitItem[]> {
  const resp = await fetchImpl(`${API_BASE}/internal/grooming/split`, {
    method: 'POST',
    headers: await apiHeaders(),
  });
  if (!resp.ok) throw new Error(`Split preview failed: ${resp.status}`);
  return unwrapSplitPreview(await resp.json().catch(() => ({})));
}

export async function applySplitItems(
  items: readonly ProposedSplitItem[],
  fetchImpl: typeof fetch = fetch
): Promise<SplitApplyResponse> {
  const body: SplitApplyRequest = { items: [...items] };
  const resp = await fetchImpl(`${API_BASE}/internal/grooming/split/apply`, {
    method: 'POST',
    headers: await apiHeaders(),
    body: JSON.stringify(body),
  });
  if (!resp.ok) throw new Error(`Split apply failed: ${resp.status}`);
  const payload: unknown = await resp.json().catch(() => ({}));
  return isRecord(payload) ? payload : {};
}

export {
  applySplitItems as applyAcceptedSplitItems,
  applySplitItems as applySplitProposal,
  applySplitItems as applySplitSelection,
  fetchSplitPreview as getSplitPreview,
  fetchSplitPreview as listSplitPreview,
  fetchSplitPreview as previewSplitPass,
  unwrapSplitPreview as splitPreviewItems,
  unwrapSplitPreview as unwrapSplitPassPreview,
};

/** Unwrap a story-state response that may be wrapped in a *ListResponse `{items:[...]}` shape. */
export function unwrapStoryState(value: unknown, identifier?: string): StoryAnswerState | null {
  if (Array.isArray(value)) {
    const match = value.find(
      (item) => isRecord(item) && (identifier === undefined || item.identifier === identifier)
    );
    const chosen: unknown = match ?? value[0];
    return isRecord(chosen) ? chosen : null;
  }
  if (!isRecord(value)) return null;
  const { items } = value;
  return Array.isArray(items) ? unwrapStoryState(items, identifier) : value;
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
    state: typeof refreshed.state === 'string' ? refreshed.state : STORY_STATE.TODO,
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
  return unwrapList<BackupHistoryItem>(await resp.json());
}

/** Alias for {@link listBackupHistory}. */
export const fetchBackupHistory = listBackupHistory;
export interface SecretMetadata {
  name: string;
  version: number;
  created_at?: string | null;
  updated_at?: string | null;
}

export interface SecretsListResponse {
  secrets: SecretMetadata[];
  count?: number;
}

/** Fetch secrets metadata (plaintext values are never returned). */
export async function listSecrets(fetchImpl: typeof fetch = fetch): Promise<SecretMetadata[]> {
  const resp = await fetchImpl(`${API_BASE}/api/v1/secrets`, {
    headers: await apiHeaders(),
  });
  if (!resp.ok) {
    throw new Error(`Failed to load secrets: ${resp.status}`);
  }
  const payload: unknown = await resp.json();
  if (Array.isArray(payload)) return payload as SecretMetadata[];
  if (isRecord(payload) && Array.isArray(payload.secrets)) {
    return payload.secrets as SecretMetadata[];
  }
  return unwrapList<SecretMetadata>(payload);
}

/** Create a secret; the response is metadata only. */
export async function createSecret(
  name: string,
  value: string,
  fetchImpl: typeof fetch = fetch
): Promise<SecretMetadata> {
  const resp = await fetchImpl(`${API_BASE}/api/v1/secrets`, {
    method: 'POST',
    headers: await apiHeaders(),
    body: JSON.stringify({ name, value }),
  });
  if (!resp.ok) {
    throw new Error(`Failed to create secret: ${resp.status}`);
  }
  return (await resp.json()) as SecretMetadata;
}

/** Rotate a secret by name; the response is metadata only. */
export async function rotateSecret(
  name: string,
  fetchImpl: typeof fetch = fetch
): Promise<SecretMetadata> {
  const resp = await fetchImpl(`${API_BASE}/api/v1/secrets/${encodeURIComponent(name)}/rotate`, {
    method: 'POST',
    headers: await apiHeaders(),
  });
  if (!resp.ok) {
    throw new Error(`Failed to rotate secret: ${resp.status}`);
  }
  return (await resp.json()) as SecretMetadata;
}

/** Delete a secret by name. */
export async function deleteSecret(name: string, fetchImpl: typeof fetch = fetch): Promise<void> {
  const resp = await fetchImpl(`${API_BASE}/api/v1/secrets/${encodeURIComponent(name)}`, {
    method: 'DELETE',
    headers: await apiHeaders(),
  });
  if (!resp.ok) {
    throw new Error(`Failed to delete secret: ${resp.status}`);
  }
}
export interface AdminUser {
  id?: string;
  username?: string;
  email?: string | null;
  name?: string;
  active?: boolean;
  status?: string;
  enabled?: boolean;
  groups?: string[];
  created_at?: string | null;
  updated_at?: string | null;
  last_modified_at?: string | null;
  [key: string]: unknown;
}

export interface AdminUserListResponse {
  items: AdminUser[];
  total?: number;
}

/** Fetch admin users and unwrap the backend `{ items: [...] }` list response. */
export async function listUsers(fetchImpl: typeof fetch = fetch): Promise<AdminUser[]> {
  const resp = await fetchImpl(`${API_BASE}/admin/users`, {
    headers: await apiHeaders(),
  });
  if (!resp.ok) {
    throw new Error(`Failed to load users: ${resp.status}`);
  }
  return unwrapList<AdminUser>(await resp.json());
}

/** Alias for {@link listUsers}. */
export const fetchUsers = listUsers;
