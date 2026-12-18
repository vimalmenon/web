import { unwrapListResponse } from './api';
import { API_BASE, apiHeaders } from './helios';

export { API_BASE };

export interface LeadStageCount {
  stage: string;
  count: number;
}

export interface LeadRecord {
  id?: string;
  lead_id?: string;
  name?: string;
  state?: string;
  stage?: string;
  [key: string]: unknown;
}

export class LeadsClientError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'LeadsClientError';
    this.status = status;
  }
}

export { LeadsClientError as LeadsApiError };

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

async function leadRequest(path: string, init?: RequestInit): Promise<Response> {
  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: await apiHeaders(init?.body ? { 'Content-Type': 'application/json' } : undefined),
  });
  if (!response.ok) {
    const body: unknown = await response.json().catch(() => null);
    const detail = isRecord(body) ? body.detail : undefined;
    const message = isRecord(detail) ? detail.message : isRecord(body) ? body.message : undefined;
    const detailMessage = typeof detail === 'string' ? detail : message;
    throw new LeadsClientError(
      (typeof detailMessage === 'string' && detailMessage) ||
        `Leads request failed: ${response.status}`,
      response.status
    );
  }
  return response;
}

export async function getLeadStageCounts(): Promise<LeadStageCount[]> {
  const response = await leadRequest('/leads/stage-count');
  const payload: unknown = await response.json();
  if (isRecord(payload) && !Array.isArray(payload.items) && isRecord(payload.counts)) {
    return Object.entries(payload.counts).map(([stage, count]) => ({
      stage,
      count: Number(count) || 0,
    }));
  }
  return unwrapListResponse<unknown>(payload).filter(
    (item): item is LeadStageCount =>
      isRecord(item) && typeof item.stage === 'string' && typeof item.count === 'number'
  );
}

export const fetchLeadStageCounts = getLeadStageCounts;

export async function fetchStageCounts(): Promise<LeadStageCount[]> {
  return getLeadStageCounts();
}

export async function patchLeadStage(leadId: string, stage: string): Promise<LeadRecord> {
  const response = await leadRequest(`/leads/${encodeURIComponent(leadId)}`, {
    method: 'PATCH',
    body: JSON.stringify({ stage }),
  });
  const payload: unknown = await response.json();
  if (isRecord(payload)) {
    if (Array.isArray(payload.items)) {
      if (payload.items.length === 0) {
        throw new LeadsClientError('Lead response contained no items', response.status);
      }
      return payload.items[0] as LeadRecord;
    }
    if (isRecord(payload.lead)) return payload.lead as LeadRecord;
  }
  return (Array.isArray(payload) ? payload[0] : payload) as LeadRecord;
}

export const updateLeadStage = patchLeadStage;
export const updateLeadStageClient = patchLeadStage;

export async function moveLeadStage(id: string, stage: string): Promise<LeadRecord> {
  return patchLeadStage(id, stage);
}
