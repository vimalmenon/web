import { unwrapListResponse } from './api';
import { API_BASE, apiHeaders } from './helios';

export const SITE_HOME = 'home.completeautomate.com';
export const SITE_VIMALMENON = 'vimalmenon.com';
export const SITES = [SITE_HOME, SITE_VIMALMENON] as const;

export type Site = (typeof SITES)[number];
export type SiteSuggestionAgent = 'seo' | 'content-strategist';
export type SiteSuggestionStatus = 'new' | 'story_created' | 'dismissed';

export interface SiteSuggestion {
  id: string;
  site: Site;
  agent: SiteSuggestionAgent;
  category: string;
  title: string;
  detail: string;
  impact: 'high' | 'medium' | 'low';
  page_url: string;
  status: SiteSuggestionStatus;
  story_identifier: string | null;
  created_at: string;
  updated_at: string;
}

export interface SiteSuggestionListParams {
  agent: SiteSuggestionAgent;
  site?: Site;
  status?: SiteSuggestionStatus;
}

export interface SiteSuggestionRunResult {
  site: Site;
  created: number;
  items: SiteSuggestion[];
}

export interface CreateStoryResult {
  identifier: string;
}

const endpoint = `${API_BASE}/api/v1/site-suggestions`;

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
    throw new Error(
      `Site suggestions request failed (${response.status})${detail ? `: ${detail}` : ''}`
    );
  }

  return response;
}

export async function createStoryFromSuggestion(
  id: string,
  fetchImpl: typeof fetch = fetch
): Promise<CreateStoryResult> {
  const response = await request(
    `/${encodeURIComponent(id)}/create-story`,
    { method: 'POST' },
    fetchImpl
  );
  return (await response.json()) as CreateStoryResult;
}

export async function dismissSiteSuggestion(
  id: string,
  fetchImpl: typeof fetch = fetch
): Promise<void> {
  await request(`/${encodeURIComponent(id)}/dismiss`, { method: 'POST' }, fetchImpl);
}

export async function listSiteSuggestions(
  params: SiteSuggestionListParams,
  fetchImpl: typeof fetch = fetch
): Promise<SiteSuggestion[]> {
  const query = new URLSearchParams({ agent: params.agent });
  if (params.site !== undefined) query.set('site', params.site);
  if (params.status !== undefined) query.set('status', params.status);

  const response = await request(`?${query.toString()}`, { method: 'GET' }, fetchImpl);
  return unwrapListResponse<SiteSuggestion>(await response.json());
}

export async function runSiteSuggestions(
  site: Site,
  fetchImpl: typeof fetch = fetch
): Promise<SiteSuggestionRunResult> {
  const response = await request(
    '/run',
    { method: 'POST', body: JSON.stringify({ site }) },
    fetchImpl
  );
  return (await response.json()) as SiteSuggestionRunResult;
}
