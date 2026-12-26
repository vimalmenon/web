import { unwrapListResponse } from './api';
import { API_BASE, apiHeaders } from './helios';

export type QaGapCategory =
  | 'missing_acceptance_criteria'
  | 'undocumented_business_flow'
  | 'untested_edge_case'
  | 'business_logic_mismatch';
export type QaGapSeverity = 'low' | 'medium' | 'high';
export type QaGapStatus = 'open' | 'accepted' | 'dismissed';
export type QaGapTriageAction = 'accept' | 'dismiss' | 'reopen';

export interface QaGapHistoryEntry {
  action: string;
  status: QaGapStatus;
  note: string;
  actor: string;
  at: string;
}

export interface QaGap {
  id: string;
  fingerprint: string;
  category: QaGapCategory;
  severity: QaGapSeverity;
  title: string;
  description: string;
  evidence: string;
  subject_type: string;
  subject_id: string;
  source: string;
  status: QaGapStatus;
  triage_note: string;
  triaged_by: string;
  triaged_at: string | null;
  first_seen_at: string;
  last_seen_at: string;
  seen_count: number;
  created_at: string;
  updated_at: string;
  history: QaGapHistoryEntry[];
}

export interface QaGapFilters {
  category?: QaGapCategory;
  status?: QaGapStatus;
  severity?: QaGapSeverity;
  limit?: number;
  offset?: number;
}

export interface QaGapScanResult {
  scanned_at: string;
  created: number;
  updated: number;
  suppressed: number;
  total: number;
  by_category: Record<string, number>;
  errors: string[];
  items: QaGap[];
}

const endpoint = `${API_BASE}/api/v1/qa/gaps`;

async function errorDetail(response: Response): Promise<string> {
  const text = await response.text().catch(() => '');
  if (!text) return response.statusText;
  try {
    const body: unknown = JSON.parse(text);
    if (body && typeof body === 'object' && 'detail' in body) {
      return typeof body.detail === 'string' ? body.detail : JSON.stringify(body.detail);
    }
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
  }
  return text;
}

async function request(
  path: string,
  init: RequestInit,
  fetchImpl: typeof fetch
): Promise<Response> {
  const response = await fetchImpl(`${endpoint}${path}`, {
    ...init,
    headers: await apiHeaders(),
  });
  if (!response.ok) {
    const detail = (await errorDetail(response)) || response.statusText;
    throw new Error(`QA gap request failed (${response.status})${detail ? `: ${detail}` : ''}`);
  }
  return response;
}

export async function listQaGaps(
  filters: QaGapFilters = {},
  fetchImpl: typeof fetch = fetch
): Promise<QaGap[]> {
  const query = new URLSearchParams();
  if (filters.category) query.set('category', filters.category);
  if (filters.status) query.set('status', filters.status);
  if (filters.severity) query.set('severity', filters.severity);
  if (filters.limit !== undefined) query.set('limit', String(filters.limit));
  if (filters.offset !== undefined) query.set('offset', String(filters.offset));
  const suffix = query.size > 0 ? `?${query.toString()}` : '';
  const response = await request(suffix, { method: 'GET' }, fetchImpl);
  return unwrapListResponse<QaGap>(await response.json());
}

export async function scanQaGaps(fetchImpl: typeof fetch = fetch): Promise<QaGapScanResult> {
  const response = await request('/scan', { method: 'POST' }, fetchImpl);
  return (await response.json()) as QaGapScanResult;
}

export async function triageQaGap(
  id: string,
  action: QaGapTriageAction,
  note = '',
  fetchImpl: typeof fetch = fetch
): Promise<QaGap> {
  const response = await request(
    `/${encodeURIComponent(id)}/triage`,
    {
      method: 'POST',
      body: JSON.stringify({ action, note, actor: 'product-owner' }),
    },
    fetchImpl
  );
  return (await response.json()) as QaGap;
}
