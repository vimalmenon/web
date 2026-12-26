import { unwrapListResponse } from './api';
import { API_BASE, apiHeaders } from './helios';

export const AGENT_PROFILES = ['admin', 'completeautomate', 'vimalmenon'] as const;

export type AgentProfile = (typeof AGENT_PROFILES)[number];

export interface AgentRegistryRecord {
  agent_id: string;
  name: string;
  role: string;
  responsibilities: string[];
  parent_id: string | null;
  profile_enabled: string[];
  objectives: Record<string, unknown>[];
  lessons_enabled: boolean;
}

export interface AgentDraft {
  agent_id: string;
  name: string;
  role: string;
  responsibilities: string;
  parent_id: string | null;
  profile_enabled: string[];
}

export interface AgentHierarchyNode {
  record: AgentRegistryRecord;
  children: AgentHierarchyNode[];
}

const AGENT_ID_PATTERN = /^[a-z0-9][a-z0-9-_]*$/;

export function parseResponsibilities(value: string): string[] {
  return value
    .split(/\r?\n/)
    .map((item) => item.trim())
    .filter(Boolean);
}

export function agentDescendantIds(
  records: readonly AgentRegistryRecord[],
  agentId: string
): Set<string> {
  const childrenByParent = new Map<string, string[]>();
  for (const record of records) {
    if (!record.parent_id) continue;
    const children = childrenByParent.get(record.parent_id) ?? [];
    children.push(record.agent_id);
    childrenByParent.set(record.parent_id, children);
  }
  const descendants = new Set<string>();
  const queue = [...(childrenByParent.get(agentId) ?? [])];
  while (queue.length > 0) {
    const current = queue.shift();
    if (!current || descendants.has(current) || current === agentId) continue;
    descendants.add(current);
    queue.push(...(childrenByParent.get(current) ?? []));
  }
  return descendants;
}

export function createsHierarchyCycle(
  records: readonly AgentRegistryRecord[],
  agentId: string,
  parentId: string | null
): boolean {
  const byId = new Map(records.map((record) => [record.agent_id, record]));
  let current = parentId;
  const seen = new Set<string>();
  while (current) {
    if (current === agentId) return true;
    if (seen.has(current)) return true;
    seen.add(current);
    current = byId.get(current)?.parent_id ?? null;
  }
  return false;
}

export function validateAgentDraft(
  records: readonly AgentRegistryRecord[],
  draft: AgentDraft,
  { isNew }: { isNew: boolean }
): string[] {
  const errors: string[] = [];
  const agentId = draft.agent_id.trim().toLowerCase();

  if (!agentId) {
    errors.push('Agent ID is required.');
  } else if (!AGENT_ID_PATTERN.test(agentId)) {
    errors.push('Agent ID must use lowercase letters, numbers, hyphens or underscores.');
  } else if (isNew && records.some((record) => record.agent_id === agentId)) {
    errors.push(`Agent ID "${agentId}" already exists.`);
  }

  if (!draft.name.trim()) errors.push('Name is required.');
  if (!draft.role.trim()) errors.push('Role is required.');

  if (draft.profile_enabled.length === 0) {
    errors.push('Select at least one profile.');
  }

  if (draft.parent_id) {
    const parentId = draft.parent_id;
    if (parentId === agentId) {
      errors.push('Circular hierarchy: an agent cannot report to itself.');
    } else if (!records.some((record) => record.agent_id === parentId)) {
      errors.push(`Parent agent "${parentId}" was not found.`);
    } else if (createsHierarchyCycle(records, agentId, parentId)) {
      errors.push('Circular hierarchy detected: an agent cannot report to one of its descendants.');
    }
  }

  return errors;
}

export function buildAgentHierarchy(records: readonly AgentRegistryRecord[]): AgentHierarchyNode[] {
  const byId = new Map(records.map((record) => [record.agent_id, record]));
  const childrenByParent = new Map<string, AgentRegistryRecord[]>();

  for (const record of records) {
    if (!record.parent_id || record.parent_id === record.agent_id) continue;
    if (!byId.has(record.parent_id)) continue;
    const children = childrenByParent.get(record.parent_id) ?? [];
    children.push(record);
    childrenByParent.set(record.parent_id, children);
  }

  const built = new Set<string>();
  const buildNode = (record: AgentRegistryRecord, path: Set<string>): AgentHierarchyNode => {
    built.add(record.agent_id);
    const nextPath = new Set(path);
    nextPath.add(record.agent_id);
    const children = (childrenByParent.get(record.agent_id) ?? [])
      .filter((child) => !nextPath.has(child.agent_id) && !built.has(child.agent_id))
      .map((child) => buildNode(child, nextPath));
    return { record, children };
  };

  const roots = records.filter(
    (record) =>
      !record.parent_id || record.parent_id === record.agent_id || !byId.has(record.parent_id)
  );
  const tree: AgentHierarchyNode[] = [];
  for (const root of roots) {
    if (!built.has(root.agent_id)) tree.push(buildNode(root, new Set()));
  }
  // Keep agents involved in an existing cycle visible instead of dropping them.
  for (const record of records) {
    if (!built.has(record.agent_id)) tree.push(buildNode(record, new Set()));
  }
  return tree;
}

async function responseError(resp: Response, fallback: string): Promise<string> {
  try {
    const data = (await resp.json()) as { detail?: unknown };
    if (typeof data.detail === 'string' && data.detail.trim()) return data.detail;
  } catch {
    // Ignore non-JSON error bodies and use the fallback message.
  }
  return `${fallback}: ${resp.status}`;
}

function agentRecordUrl(agentId?: string): string {
  const base = `${API_BASE}/api/v1/agent-registry/records`;
  return agentId ? `${base}/${encodeURIComponent(agentId)}` : base;
}

/** Fetch agent registry records with full CRUD fields. */
export async function listAgentRegistryRecords(
  fetchImpl: typeof fetch = fetch
): Promise<AgentRegistryRecord[]> {
  const resp = await fetchImpl(agentRecordUrl(), {
    headers: await apiHeaders(),
  });
  if (!resp.ok) {
    throw new Error(await responseError(resp, 'Failed to load agent registry'));
  }
  return unwrapListResponse<AgentRegistryRecord>(await resp.json());
}

/** Create or update an agent registry record. */
export async function saveAgentRegistryRecord(
  record: AgentRegistryRecord,
  fetchImpl: typeof fetch = fetch
): Promise<AgentRegistryRecord> {
  const resp = await fetchImpl(agentRecordUrl(record.agent_id), {
    method: 'PUT',
    headers: await apiHeaders(),
    body: JSON.stringify(record),
  });
  if (!resp.ok) {
    throw new Error(await responseError(resp, 'Failed to save agent'));
  }
  return (await resp.json()) as AgentRegistryRecord;
}

/** Delete an agent registry record. */
export async function deleteAgentRegistryRecord(
  agentId: string,
  fetchImpl: typeof fetch = fetch
): Promise<void> {
  const resp = await fetchImpl(agentRecordUrl(agentId), {
    method: 'DELETE',
    headers: await apiHeaders(),
  });
  if (!resp.ok) {
    throw new Error(await responseError(resp, 'Failed to delete agent'));
  }
}
