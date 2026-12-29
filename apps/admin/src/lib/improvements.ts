/**
 * Improvements API client for the Postgres-backed improvements storage.
 *
 * Endpoints:
 *   GET    /api/v1/improvements          — list with filters + pagination
 *   GET    /api/v1/improvements/:id      — get one
 *   POST   /api/v1/improvements          — create
 *   PATCH  /api/v1/improvements/:id      — update (status, story/epic links)
 *   DELETE /api/v1/improvements/:id      — delete
 */

import { API_BASE, apiHeaders } from './helios';

// ─── Types ────────────────────────────────────────────────────────────────────

export type ImprovementPriority = 'high' | 'medium' | 'low';
export type ImprovementScope = 'admin' | 'home' | 'vimalmenon';
export type ImprovementStatus = 'proposed' | 'approved' | 'rejected' | 'delayed' | 'converted';

export interface Improvement {
  id: string;
  title: string;
  description: string;
  acceptance_criteria: string;
  priority: ImprovementPriority;
  category: string;
  scope: ImprovementScope;
  evidence: string;
  proposer: string;
  status: ImprovementStatus;
  story_id: string | null;
  epic_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface ImprovementCreate {
  title: string;
  description: string;
  acceptance_criteria: string;
  priority: ImprovementPriority;
  category: string;
  scope: ImprovementScope;
  evidence: string;
  proposer: string;
}

export interface ImprovementUpdate {
  status?: ImprovementStatus;
  story_id?: string | null;
  epic_id?: string | null;
}

export interface ImprovementListFilters {
  status?: ImprovementStatus[];
  proposer?: string;
  priority?: ImprovementPriority[];
  category?: string;
  scope?: ImprovementScope;
  sort?: 'created_at' | 'priority' | 'status';
  order?: 'asc' | 'desc';
  limit?: number;
  offset?: number;
}

export interface ImprovementListResponse {
  items: Improvement[];
  total: number;
  limit: number;
  offset: number;
}

// ─── Client ───────────────────────────────────────────────────────────────────

export async function listImprovements(
  filters: ImprovementListFilters = {}
): Promise<ImprovementListResponse> {
  const params = new URLSearchParams();
  if (filters.status?.length) params.set('status', filters.status.join(','));
  if (filters.proposer) params.set('proposer', filters.proposer);
  if (filters.priority?.length) params.set('priority', filters.priority.join(','));
  if (filters.category) params.set('category', filters.category);
  if (filters.scope) params.set('scope', filters.scope);
  if (filters.sort) params.set('sort', filters.sort);
  if (filters.order) params.set('order', filters.order);
  if (filters.limit !== undefined) params.set('limit', String(filters.limit));
  if (filters.offset !== undefined) params.set('offset', String(filters.offset));

  const query = params.toString();
  const url = `${API_BASE}/api/v1/improvements${query ? `?${query}` : ''}`;

  const resp = await fetch(url, {
    method: 'GET',
    headers: await apiHeaders(),
  });

  if (!resp.ok) {
    throw new Error(`Failed to list improvements: ${resp.status}`);
  }

  return (await resp.json()) as ImprovementListResponse;
}

export async function getImprovement(id: string): Promise<Improvement> {
  const resp = await fetch(`${API_BASE}/api/v1/improvements/${id}`, {
    method: 'GET',
    headers: await apiHeaders(),
  });

  if (!resp.ok) {
    throw new Error(`Failed to get improvement: ${resp.status}`);
  }

  return (await resp.json()) as Improvement;
}

export async function createImprovement(data: ImprovementCreate): Promise<Improvement> {
  const resp = await fetch(`${API_BASE}/api/v1/improvements`, {
    method: 'POST',
    headers: await apiHeaders(),
    body: JSON.stringify(data),
  });

  if (!resp.ok) {
    throw new Error(`Failed to create improvement: ${resp.status}`);
  }

  return (await resp.json()) as Improvement;
}

export async function updateImprovement(id: string, data: ImprovementUpdate): Promise<Improvement> {
  const resp = await fetch(`${API_BASE}/api/v1/improvements/${id}`, {
    method: 'PATCH',
    headers: await apiHeaders(),
    body: JSON.stringify(data),
  });

  if (!resp.ok) {
    throw new Error(`Failed to update improvement: ${resp.status}`);
  }

  return (await resp.json()) as Improvement;
}

export async function deleteImprovement(id: string): Promise<void> {
  const resp = await fetch(`${API_BASE}/api/v1/improvements/${id}`, {
    method: 'DELETE',
    headers: await apiHeaders(),
  });

  if (!resp.ok) {
    throw new Error(`Failed to delete improvement: ${resp.status}`);
  }
}
