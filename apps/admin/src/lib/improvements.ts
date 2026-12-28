import { API_BASE, apiHeaders } from './helios';

export type ImprovementStatus = 'Proposed' | 'Approved' | 'Rejected' | 'Delayed' | 'Converted';

export interface Improvement {
  id: string;
  title: string;
  description: string;
  acceptance_criteria: string;
  priority: number | string | null;
  category: string;
  scope: string;
  evidence?: string[] | string | null;
  proposer: string;
  status: ImprovementStatus | string;
  created_at: string;
  updated_at: string;
  story_id?: string | null;
  epic_id?: string | null;
  storyId?: string | null;
  epicId?: string | null;
  converted_story_id?: string | null;
  converted_epic_id?: string | null;
}

const STATUS_LABELS: Record<string, ImprovementStatus> = {
  proposed: 'Proposed',
  approved: 'Approved',
  rejected: 'Rejected',
  delayed: 'Delayed',
  converted: 'Converted',
};

export function normalizeImprovementStatus(value: string | null | undefined): ImprovementStatus {
  return STATUS_LABELS[(value ?? '').trim().toLowerCase()] ?? 'Proposed';
}

export function improvementEvidence(improvement: Improvement): string[] {
  const value = improvement.evidence;
  if (Array.isArray(value))
    return value.filter(
      (entry): entry is string => typeof entry === 'string' && entry.trim().length > 0
    );
  if (typeof value === 'string' && value.trim()) return [value.trim()];
  return [];
}

export function improvementStoryId(improvement: Improvement): string | null {
  return improvement.story_id ?? improvement.storyId ?? improvement.converted_story_id ?? null;
}

export function improvementEpicId(improvement: Improvement): string | null {
  return improvement.epic_id ?? improvement.epicId ?? improvement.converted_epic_id ?? null;
}

export async function getImprovement(
  id: string,
  fetchImpl: typeof fetch = fetch
): Promise<Improvement | null> {
  const resp = await fetchImpl(`${API_BASE}/api/v1/improvements/${encodeURIComponent(id)}`, {
    headers: await apiHeaders(),
  });
  if (resp.status === 404) return null;
  if (!resp.ok) {
    throw new Error(`Failed to load improvement: ${resp.status}`);
  }
  return (await resp.json()) as Improvement;
}

export async function updateImprovementStatus(
  id: string,
  status: ImprovementStatus,
  fetchImpl: typeof fetch = fetch
): Promise<Improvement> {
  const resp = await fetchImpl(`${API_BASE}/api/v1/improvements/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: await apiHeaders(),
    body: JSON.stringify({ status }),
  });
  if (!resp.ok) {
    throw new Error(`Failed to update improvement: ${resp.status}`);
  }
  return (await resp.json()) as Improvement;
}
