import { unwrapListResponse } from './api';
import { API_BASE, apiHeaders, withProfileQuery } from './helios';

export type FeatureStatus = 'live' | 'beta' | 'planned' | 'deprecated';

export interface FeatureCatalogEntry {
  key: string;
  name: string;
  description: string;
  status: string;
  owning_agent: string;
  canonical_feature_key: string | null;
  aliases: string[];
  docs_slug: string | null;
  docs_title: string | null;
  routes: string[];
  api_endpoints: string[];
  done: number;
  total: number;
  last_updated: string | null;
  source: string;
  scope?: string | null;
}

export function normalizeScope(scope?: string | null): string {
  const trimmed = scope?.trim() ?? '';
  return trimmed === '' ? 'Unscoped' : trimmed;
}

export interface FeatureFormPayload {
  key: string;
  name: string;
  description?: string;
  owning_agent?: string;
  status?: string;
  scope?: string | null;
}

export const FEATURE_STATUSES = ['live', 'beta', 'planned', 'deprecated'] as const;

export function statusTone(status: string): 'success' | 'info' | 'warning' | 'neutral' {
  switch (status) {
    case 'live':
      return 'success';
    case 'beta':
      return 'info';
    case 'planned':
      return 'warning';
    default:
      return 'neutral';
  }
}

export async function getFeatures(profile?: string | null): Promise<FeatureCatalogEntry[]> {
  const resp = await fetch(withProfileQuery(`${API_BASE}/api/v1/features`, profile), {
    headers: await apiHeaders(),
  });
  if (!resp.ok) throw new Error(`Features request failed: ${resp.status}`);
  return unwrapListResponse<FeatureCatalogEntry>(await resp.json());
}

export async function getFeature(key: string): Promise<FeatureCatalogEntry> {
  const resp = await fetch(`${API_BASE}/api/v1/features/${encodeURIComponent(key)}`, {
    headers: await apiHeaders(),
  });
  if (!resp.ok) throw new Error(`Feature fetch failed: ${resp.status}`);
  return (await resp.json()) as FeatureCatalogEntry;
}

export async function createFeature(payload: FeatureFormPayload): Promise<FeatureCatalogEntry> {
  const { scope, ...rest } = payload;
  const body: Record<string, unknown> = { ...rest };
  const trimmedScope = scope?.trim();
  if (trimmedScope) body.scope = trimmedScope;

  const resp = await fetch(`${API_BASE}/api/v1/features`, {
    method: 'POST',
    headers: { ...(await apiHeaders()), 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!resp.ok) throw new Error(`Feature create failed: ${resp.status}`);
  return (await resp.json()) as FeatureCatalogEntry;
}
