/** Typed admin client for the Hestia hub knowledge browse/publish endpoints. */
import { unwrapListResponse } from './api';
import { API_BASE, apiHeaders } from './helios';

/** One published hub knowledge item. */
export interface HubKnowledgeItem {
  id: string;
  title: string;
  content?: string;
  tags?: string[];
  author?: string;
  metadata?: Record<string, unknown>;
  created_at?: string;
  updated_at?: string;
  [key: string]: unknown;
}

/** Envelope returned by the hub browse endpoint. */
export interface HubKnowledgeListResponse {
  items: HubKnowledgeItem[];
  total?: number;
}

/** Payload accepted by the hub publish endpoint. */
export interface HubPublishRequest {
  id?: string;
  title: string;
  content?: string;
  tags?: string[];
  metadata?: Record<string, unknown>;
}

export const HUB_KNOWLEDGE_URL = `${API_BASE}/api/v1/hub/knowledge`;
export const HUB_KNOWLEDGE_PUBLISH_URL = `${HUB_KNOWLEDGE_URL}/publish`;

async function readErrorDetail(resp: Response): Promise<string | null> {
  try {
    const data = (await resp.json()) as { detail?: unknown };
    return typeof data.detail === 'string' && data.detail.trim() ? data.detail : null;
  } catch {
    return null;
  }
}

/** Browse hub knowledge items, unwrapping the `{ items: [...] }` ListResponse. */
export async function listHubKnowledge(
  fetchImpl: typeof fetch = fetch
): Promise<HubKnowledgeItem[]> {
  const resp = await fetchImpl(HUB_KNOWLEDGE_URL, {
    headers: await apiHeaders(),
  });
  if (!resp.ok) {
    const detail = await readErrorDetail(resp);
    throw new Error(detail ?? `Failed to load hub knowledge: ${resp.status}`);
  }
  const raw: unknown = await resp.json();
  return unwrapListResponse<HubKnowledgeItem>(raw);
}

/** Publish a hub knowledge item and return the stored record. */
export async function publishHubKnowledge(
  payload: HubPublishRequest,
  fetchImpl: typeof fetch = fetch
): Promise<HubKnowledgeItem> {
  const resp = await fetchImpl(HUB_KNOWLEDGE_PUBLISH_URL, {
    method: 'POST',
    headers: await apiHeaders(),
    body: JSON.stringify(payload),
  });
  if (!resp.ok) {
    const detail = await readErrorDetail(resp);
    throw new Error(detail ?? `Failed to publish hub knowledge: ${resp.status}`);
  }
  const raw: unknown = await resp.json();
  if (
    raw &&
    typeof raw === 'object' &&
    !Array.isArray(raw) &&
    Array.isArray((raw as HubKnowledgeListResponse).items)
  ) {
    const items = unwrapListResponse<HubKnowledgeItem>(raw);
    if (items.length > 0) return items[0];
  }
  return raw as HubKnowledgeItem;
}
