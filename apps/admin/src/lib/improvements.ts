import { API_BASE, apiHeaders } from './helios';

export type Priority = 'high' | 'medium' | 'low';
export type Scope = 'admin' | 'home' | 'vimalmenon';
export type Status = 'proposed' | 'approved' | 'rejected' | 'delayed' | 'converted';

export interface Improvement {
  id: string;
  title: string;
  description: string;
  acceptance_criteria: string;
  priority: Priority;
  category: string;
  scope: Scope;
  evidence: string;
  proposer: string;
  status: Status;
  story_id: string | null;
  epic_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface ImprovementListResponse {
  items: Improvement[];
  total: number;
  limit: number;
  offset: number;
}

export interface ImprovementFilters {
  status?: Status[];
  proposer?: string;
  priority?: Priority[];
  category?: string;
  scope?: Scope;
  sort?: 'created_at' | 'priority' | 'status';
  order?: 'asc' | 'desc';
  limit?: number;
  offset?: number;
}

export async function getImprovements(
  filters: ImprovementFilters = {}
): Promise<ImprovementListResponse> {
  const params = new URLSearchParams();

  if (filters.status && filters.status.length > 0) {
    params.set('status', filters.status.join(','));
  }
  if (filters.proposer) {
    params.set('proposer', filters.proposer);
  }
  if (filters.priority && filters.priority.length > 0) {
    params.set('priority', filters.priority.join(','));
  }
  if (filters.category) {
    params.set('category', filters.category);
  }
  if (filters.scope) {
    params.set('scope', filters.scope);
  }
  if (filters.sort) {
    params.set('sort', filters.sort);
  }
  if (filters.order) {
    params.set('order', filters.order);
  }
  if (filters.limit !== undefined) {
    params.set('limit', String(filters.limit));
  }
  if (filters.offset !== undefined) {
    params.set('offset', String(filters.offset));
  }

  const resp = await fetch(`${API_BASE}/api/v1/improvements?${params.toString()}`, {
    headers: await apiHeaders(),
  });
  if (!resp.ok) {
    throw new Error(`Failed to fetch improvements: ${resp.status}`);
  }
  return (await resp.json()) as ImprovementListResponse;
}

export async function getImprovement(id: string): Promise<Improvement> {
  const resp = await fetch(`${API_BASE}/api/v1/improvements/${id}`, {
    headers: await apiHeaders(),
  });
  if (!resp.ok) {
    throw new Error(`Failed to fetch improvement: ${resp.status}`);
  }
  return (await resp.json()) as Improvement;
}

export async function updateImprovementStatus(id: string, status: Status): Promise<Improvement> {
  const resp = await fetch(`${API_BASE}/api/v1/improvements/${id}`, {
    method: 'PATCH',
    headers: await apiHeaders(),
    body: JSON.stringify({ status }),
  });
  if (!resp.ok) {
    throw new Error(`Failed to update improvement: ${resp.status}`);
  }
  return (await resp.json()) as Improvement;
}

const STATUS_LABELS: Record<string, string> = {
  proposed: 'Proposed',
  approved: 'Approved',
  rejected: 'Rejected',
  delayed: 'Delayed',
  converted: 'Converted',
};

export function improvementStatusLabel(status: string | null | undefined): string {
  return STATUS_LABELS[(status ?? '').trim().toLowerCase()] ?? 'Proposed';
}

export function improvementStatusKey(status: string | null | undefined): Status {
  const normalized = (status ?? '').trim().toLowerCase();
  return normalized in STATUS_LABELS ? (normalized as Status) : 'proposed';
}

export function improvementEvidence(improvement: Improvement): string[] {
  const value = improvement.evidence as unknown;
  if (Array.isArray(value)) {
    return value.filter(
      (entry): entry is string => typeof entry === 'string' && entry.trim().length > 0
    );
  }
  if (typeof value === 'string' && value.trim()) {
    const trimmed = value.trim();
    const urls = trimmed.match(/https?:\/\/[^\s]+/g);
    return urls && urls.length > 0 ? urls : [trimmed];
  }
  return [];
}

export interface ImprovementCreate {
  title: string;
  description: string;
  acceptance_criteria: string;
  priority: Priority;
  category: string;
  scope: Scope;
  evidence: string;
  proposer: string;
}

export async function createImprovement(input: ImprovementCreate): Promise<Improvement> {
  const resp = await fetch(`${API_BASE}/api/v1/improvements`, {
    method: 'POST',
    headers: await apiHeaders(),
    body: JSON.stringify(input),
  });
  if (!resp.ok) {
    throw new Error(`Failed to create improvement: ${resp.status}`);
  }
  return (await resp.json()) as Improvement;
}

export interface ConversionStoryUpdate {
  improvement_id: string;
  title: string;
  priority: Priority;
}

export interface ConversionRequest {
  improvement_ids: string[];
  create_epic: boolean;
  new_epic_title?: string;
  new_epic_description?: string;
  existing_epic_id?: string;
  stories?: ConversionStoryUpdate[];
}

export interface ConversionResponse {
  epic_id: string | null;
  story_ids: string[];
}

export async function convertImprovements(request: ConversionRequest): Promise<ConversionResponse> {
  const resp = await fetch(`${API_BASE}/api/v1/improvements/convert`, {
    method: 'POST',
    headers: await apiHeaders(),
    body: JSON.stringify(request),
  });
  if (!resp.ok) {
    throw new Error(`Failed to convert improvements: ${resp.status}`);
  }
  return (await resp.json()) as ConversionResponse;
}

/** Alias matching the standardized list endpoint name. */
export const listImprovements = getImprovements;

export async function deleteImprovement(id: string): Promise<void> {
  const resp = await fetch(`${API_BASE}/api/v1/improvements/${id}`, {
    method: 'DELETE',
    headers: await apiHeaders(),
  });
  if (!resp.ok) {
    throw new Error(`Failed to delete improvement: ${resp.status}`);
  }
}
