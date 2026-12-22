import { unwrapListResponse, type ListResponse } from './api';
import { API_BASE, apiHeaders } from './helios';

export { API_BASE } from './helios';

/** One field-level schema violation returned by the scope profile API (COM-949). */
export interface ScopeProfileFieldError {
  field: string;
  code: string;
  message: string;
}

export interface ScopeProfileValidationDetail {
  message: string;
  field?: string | null;
  schema_version?: number;
  errors?: ScopeProfileFieldError[];
}

/** Error carrying the backend's field-level validation detail to the UI. */
export class ScopePayloadError extends Error {
  readonly field: string | null;
  readonly errors: ScopeProfileFieldError[];
  readonly schemaVersion: number | null;

  constructor(detail: ScopeProfileValidationDetail, fallback: string) {
    super(detail.message || fallback);
    this.name = 'ScopePayloadError';
    this.field = detail.field ?? null;
    this.errors = detail.errors ?? [];
    this.schemaVersion = detail.schema_version ?? null;
  }
}

async function parseScopeError(resp: Response, fallback: string): Promise<ScopePayloadError> {
  try {
    const data = (await resp.json()) as { detail?: unknown };
    const detail = data?.detail;
    if (typeof detail === 'string' && detail.trim()) {
      return new ScopePayloadError({ message: detail }, fallback);
    }
    if (detail && typeof detail === 'object') {
      const typed = detail as Partial<ScopeProfileValidationDetail>;
      const errors = Array.isArray(typed.errors)
        ? typed.errors.filter(
            (entry): entry is ScopeProfileFieldError =>
              !!entry &&
              typeof entry === 'object' &&
              typeof (entry as ScopeProfileFieldError).field === 'string' &&
              typeof (entry as ScopeProfileFieldError).code === 'string' &&
              typeof (entry as ScopeProfileFieldError).message === 'string'
          )
        : [];
      return new ScopePayloadError(
        {
          message: typeof typed.message === 'string' && typed.message ? typed.message : fallback,
          field: typeof typed.field === 'string' ? typed.field : null,
          schema_version:
            typeof typed.schema_version === 'number' ? typed.schema_version : undefined,
          errors,
        },
        fallback
      );
    }
  } catch {
    // response had no JSON body — fall through to the generic message
  }
  return new ScopePayloadError({ message: fallback }, fallback);
}

export interface Guideline {
  id: string;
  title: string;
  content: string;
  category: string;
  priority: number;
  tags: string[];
  created_at: string;
  updated_at: string;
}

export interface OracleDecision {
  id: string;
  question: string;
  decision: string;
  rationale: string;
  clarifying_question: string;
  guidelines_used: string[];
  correct: boolean | null;
  created_at: string;
}

export interface OracleFocus {
  focus: string;
  top_guidelines: Guideline[];
  recent_decisions: OracleDecision[];
  focused: string[];
  defocused: string[];
}

export interface OracleFocusChat {
  action: string;
  target: string;
  clarifying_question: string;
  focused: string[];
  defocused: string[];
}

export interface Proposal {
  id: string;
  type: string;
  title: string;
  content: string;
  category: string;
  priority: number;
  status: string;
  created_at: string;
}

export interface GapItem {
  title: string;
  description: string;
  severity: string;
  priority: number;
}

export interface GapReportResponse {
  gaps: GapItem[];
  baseline: Guideline[];
}

export async function getOracleFocus(): Promise<OracleFocus> {
  const resp = await fetch(`${API_BASE}/api/v1/oracle/focus`, {
    headers: await apiHeaders(),
  });
  if (!resp.ok) throw new Error(`Failed to load Oracle focus: ${resp.status}`);
  return (await resp.json()) as OracleFocus;
}

export async function listGuidelines(): Promise<Guideline[]> {
  const resp = await fetch(`${API_BASE}/api/v1/oracle/guidelines`, {
    headers: await apiHeaders(),
  });
  if (!resp.ok) throw new Error(`Failed to load guidelines: ${resp.status}`);
  return unwrapListResponse<Guideline>(await resp.json());
}

export async function upsertGuideline(input: {
  id?: string;
  title: string;
  content: string;
  category?: string;
  priority?: number;
  tags?: string[];
}): Promise<Guideline> {
  const resp = await fetch(`${API_BASE}/api/v1/oracle/guidelines`, {
    method: 'POST',
    headers: await apiHeaders(),
    body: JSON.stringify(input),
  });
  if (!resp.ok) throw new Error(`Failed to save guideline: ${resp.status}`);
  return (await resp.json()) as Guideline;
}

export async function deleteGuideline(id: string): Promise<void> {
  const resp = await fetch(`${API_BASE}/api/v1/oracle/guidelines/${id}`, {
    method: 'DELETE',
    headers: await apiHeaders(),
  });
  if (!resp.ok) throw new Error(`Failed to delete guideline: ${resp.status}`);
}

export async function queryOracle(question: string): Promise<OracleDecision> {
  const resp = await fetch(`${API_BASE}/api/v1/oracle/query`, {
    method: 'POST',
    headers: await apiHeaders(),
    body: JSON.stringify({ question }),
  });
  if (!resp.ok) throw new Error(`Oracle query failed: ${resp.status}`);
  const result = (await resp.json()) as { decision: OracleDecision };
  return result.decision;
}

export async function proposeImprovements(): Promise<Proposal[]> {
  const resp = await fetch(`${API_BASE}/api/v1/oracle/improve`, {
    method: 'POST',
    headers: await apiHeaders(),
  });
  if (!resp.ok) throw new Error(`Failed to propose improvements: ${resp.status}`);
  return (await resp.json()) as Proposal[];
}

export async function listProposals(): Promise<Proposal[]> {
  const resp = await fetch(`${API_BASE}/api/v1/oracle/proposals`, {
    headers: await apiHeaders(),
  });
  if (!resp.ok) throw new Error(`Failed to load proposals: ${resp.status}`);
  return unwrapListResponse<Proposal>(await resp.json());
}

export async function approveProposal(id: string): Promise<Proposal> {
  const resp = await fetch(`${API_BASE}/api/v1/oracle/proposals/${id}/approve`, {
    method: 'POST',
    headers: await apiHeaders(),
  });
  if (!resp.ok) throw new Error(`Failed to approve proposal: ${resp.status}`);
  return (await resp.json()) as Proposal;
}

export async function rejectProposal(id: string): Promise<Proposal> {
  const resp = await fetch(`${API_BASE}/api/v1/oracle/proposals/${id}/reject`, {
    method: 'POST',
    headers: await apiHeaders(),
  });
  if (!resp.ok) throw new Error(`Failed to reject proposal: ${resp.status}`);
  return (await resp.json()) as Proposal;
}

export async function getGapReport(): Promise<GapReportResponse> {
  const resp = await fetch(`${API_BASE}/api/v1/oracle/gap-report`, {
    headers: await apiHeaders(),
  });
  if (!resp.ok) throw new Error(`Failed to load gap report: ${resp.status}`);
  return (await resp.json()) as GapReportResponse;
}

export async function focusOracle(message: string): Promise<OracleFocusChat> {
  const resp = await fetch(`${API_BASE}/api/v1/oracle/focus`, {
    method: 'POST',
    headers: await apiHeaders(),
    body: JSON.stringify({ message }),
  });
  if (!resp.ok) throw new Error(`Failed to update Oracle focus: ${resp.status}`);
  return (await resp.json()) as OracleFocusChat;
}

export interface OracleQuestion {
  id: string;
  question: string;
  answer: string;
  status: string;
  created_at: string;
  answered_at: string | null;
}

export interface OracleDigest {
  updated: boolean;
  summary: string;
  last_digest_at: string | null;
}

export interface OracleKnowledge {
  content: string;
  updated_at: string | null;
}

export async function listQuestions(): Promise<OracleQuestion[]> {
  const resp = await fetch(`${API_BASE}/api/v1/oracle/questions`, {
    headers: await apiHeaders(),
  });
  if (!resp.ok) throw new Error(`Failed to load Oracle questions: ${resp.status}`);
  return unwrapListResponse<OracleQuestion>(await resp.json());
}

export async function askQuestion(question: string): Promise<OracleQuestion> {
  const resp = await fetch(`${API_BASE}/api/v1/oracle/questions`, {
    method: 'POST',
    headers: await apiHeaders(),
    body: JSON.stringify({ question }),
  });
  if (!resp.ok) throw new Error(`Failed to ask the Oracle: ${resp.status}`);
  return (await resp.json()) as OracleQuestion;
}

export async function answerQuestion(id: string, answer: string): Promise<OracleQuestion> {
  const resp = await fetch(`${API_BASE}/api/v1/oracle/questions/${id}/answer`, {
    method: 'POST',
    headers: await apiHeaders(),
    body: JSON.stringify({ answer }),
  });
  if (!resp.ok) throw new Error(`Failed to answer the question: ${resp.status}`);
  return (await resp.json()) as OracleQuestion;
}

export async function digestOracle(): Promise<OracleDigest> {
  const resp = await fetch(`${API_BASE}/api/v1/oracle/digest`, {
    method: 'POST',
    headers: await apiHeaders(),
  });
  if (!resp.ok) throw new Error(`Oracle digest failed: ${resp.status}`);
  return (await resp.json()) as OracleDigest;
}

export async function getKnowledge(): Promise<OracleKnowledge> {
  const resp = await fetch(`${API_BASE}/api/v1/oracle/knowledge`, {
    headers: await apiHeaders(),
  });
  if (!resp.ok) throw new Error(`Failed to load Oracle knowledge: ${resp.status}`);
  return (await resp.json()) as OracleKnowledge;
}

export interface FocusAreasFallback {
  focuses: string[];
  active: string | null;
  features: Record<string, string | null>;
}

export interface FocusAreas extends FocusAreasFallback {
  profile?: string;
  inherited?: boolean;
  version?: number;
  updated_at?: string | null;
  fallback?: FocusAreasFallback;
}

export async function listFocusAreas(profile?: string): Promise<FocusAreas> {
  const query = profile ? `?profile=${encodeURIComponent(profile)}` : '';
  const resp = await fetch(`${API_BASE}/api/v1/oracle/focus-areas${query}`, {
    headers: await apiHeaders(),
  });
  if (!resp.ok) throw new Error(`Failed to load focus areas: ${resp.status}`);
  return (await resp.json()) as FocusAreas;
}

export async function addFocusArea(
  name: string,
  feature?: string | null,
  profile?: string
): Promise<FocusAreas> {
  const resp = await fetch(`${API_BASE}/api/v1/oracle/focus-areas`, {
    method: 'POST',
    headers: await apiHeaders(),
    body: JSON.stringify({
      name,
      ...(feature ? { feature } : {}),
      ...(profile ? { profile } : {}),
    }),
  });
  if (!resp.ok) {
    try {
      const data = (await resp.json()) as { detail?: unknown };
      if (typeof data.detail === 'string') throw new Error(data.detail);
    } catch (error) {
      if (error instanceof Error) throw error;
    }
    throw new Error(`Failed to add focus area: ${resp.status}`);
  }
  return (await resp.json()) as FocusAreas;
}

export async function activateFocusArea(
  name: string,
  feature?: string | null,
  profile?: string
): Promise<FocusAreas> {
  const resp = await fetch(`${API_BASE}/api/v1/oracle/focus-areas/activate`, {
    method: 'POST',
    headers: await apiHeaders(),
    body: JSON.stringify({
      name,
      ...(feature ? { feature } : {}),
      ...(profile ? { profile } : {}),
    }),
  });
  if (!resp.ok) {
    try {
      const data = (await resp.json()) as { detail?: unknown };
      if (typeof data.detail === 'string') throw new Error(data.detail);
    } catch (error) {
      if (error instanceof Error) throw error;
    }
    throw new Error(`Failed to activate focus area: ${resp.status}`);
  }
  return (await resp.json()) as FocusAreas;
}

export async function deleteFocusArea(name: string, profile?: string): Promise<FocusAreas> {
  const resp = await fetch(`${API_BASE}/api/v1/oracle/focus-areas`, {
    method: 'DELETE',
    headers: await apiHeaders(),
    body: JSON.stringify({ name, ...(profile ? { profile } : {}) }),
  });
  if (!resp.ok) {
    try {
      const data = (await resp.json()) as { detail?: unknown };
      if (typeof data.detail === 'string') throw new Error(data.detail);
    } catch (error) {
      if (error instanceof Error) throw error;
    }
    throw new Error(`Failed to delete focus area: ${resp.status}`);
  }
  return (await resp.json()) as FocusAreas;
}

export async function clearActiveFocus(profile?: string): Promise<FocusAreas> {
  const resp = await fetch(`${API_BASE}/api/v1/oracle/focus-areas/clear`, {
    method: 'POST',
    headers: profile
      ? { 'Content-Type': 'application/json', ...(await apiHeaders()) }
      : await apiHeaders(),
    ...(profile ? { body: JSON.stringify({ profile }) } : {}),
  });
  if (!resp.ok) throw new Error(`Failed to clear active focus: ${resp.status}`);
  return (await resp.json()) as FocusAreas;
}

export async function deriveFocusAreas(profile?: string): Promise<FocusAreas> {
  const resp = await fetch(`${API_BASE}/api/v1/oracle/focus-areas/derive`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(await apiHeaders()) },
    body: JSON.stringify({ profile: profile ?? 'admin', actor: 'admin' }),
  });
  if (!resp.ok) {
    throw await parseScopeError(
      resp,
      `Failed to derive focus areas from business intent: ${resp.status}`
    );
  }
  return (await resp.json()) as FocusAreas;
}

/** The editable, versioned Oracle scope. */
export interface OracleScope {
  scope_text: string;
  in_scope: string[];
  out_of_scope: string[];
  version: number;
  updated_at: string | null;
  updated_by: string;
  history: Array<Record<string, unknown>>;
}

export async function getOracleScope(): Promise<OracleScope> {
  const resp = await fetch(`${API_BASE}/api/v1/oracle/scope`, {
    headers: await apiHeaders(),
  });
  if (!resp.ok) throw new Error(`Failed to load Oracle scope: ${resp.status}`);
  return (await resp.json()) as OracleScope;
}

export async function updateOracleScope(input: {
  scope_text: string;
  in_scope?: string[];
  out_of_scope?: string[];
}): Promise<OracleScope> {
  const resp = await fetch(`${API_BASE}/api/v1/oracle/scope`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...(await apiHeaders()) },
    body: JSON.stringify(input),
  });
  if (!resp.ok) throw new Error(`Failed to update Oracle scope: ${resp.status}`);
  return (await resp.json()) as OracleScope;
}

export async function rollbackScope(version: number): Promise<OracleScope> {
  const resp = await fetch(`${API_BASE}/api/v1/oracle/scope/rollback`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(await apiHeaders()) },
    body: JSON.stringify({ version }),
  });
  if (!resp.ok) throw new Error(`Failed to rollback Oracle scope: ${resp.status}`);
  return (await resp.json()) as OracleScope;
}

/** A feature diff in a simulated scope change. */
export interface SimulationFeatureDiff {
  added: string[];
  removed: string[];
}

/** A story reclassified or orphaned by a simulated scope change. */
export interface SimulationStoryEffect {
  identifier: string;
  title: string;
  state: string;
  feature: string;
  effect: string;
}

/** A focus area defocused by a simulated scope change. */
export interface SimulationFocusEffect {
  name: string;
  feature: string | null;
  effect: string;
}

/** Before/after diff of a simulated scope change. */
export interface SimulationDiff {
  scope_text_changed: boolean;
  scope_text_unified: string;
  features: SimulationFeatureDiff;
  stories: SimulationStoryEffect[];
  orphaned_count: number;
  reclassified_count: number;
  focus_areas: SimulationFocusEffect[];
}

/** A structured validation error from a failed simulation. */
export interface SimulationError {
  feature: string;
  conflicting_story_ids: string[];
  message: string;
}

/** A staged, invalid, or applied scope-change simulation. */
export interface SimulationResult {
  id: string;
  status: string;
  requested_by: string;
  requested_at: string | null;
  base_version: number;
  proposed_scope_text: string;
  proposed_in_scope: string[];
  proposed_out_of_scope: string[];
  diff: SimulationDiff | null;
  errors: SimulationError[];
  applied_version: number | null;
  applied_at: string | null;
  audit_ref: string | null;
  diff_hash: string | null;
  approver: string | null;
  approved_at: string | null;
  rejected_by: string | null;
  rejected_at: string | null;
  rejection_reason: string | null;
  audit: Record<string, unknown>;
}

export async function simulateScopeChange(input: {
  scope_text: string;
  in_scope?: string[];
  out_of_scope?: string[];
  requested_by?: string;
}): Promise<SimulationResult> {
  const resp = await fetch(`${API_BASE}/api/v1/oracle/scope/simulate`, {
    method: 'POST',
    headers: await apiHeaders(),
    body: JSON.stringify(input),
  });
  if (!resp.ok) throw new Error(`Failed to simulate Oracle scope change: ${resp.status}`);
  return (await resp.json()) as SimulationResult;
}

export async function getScopeSimulation(id: string): Promise<SimulationResult> {
  const resp = await fetch(`${API_BASE}/api/v1/oracle/scope/simulate/${id}`, {
    headers: await apiHeaders(),
  });
  if (!resp.ok) throw new Error(`Failed to load scope simulation: ${resp.status}`);
  return (await resp.json()) as SimulationResult;
}

export async function applyScopeSimulation(
  id: string,
  updatedBy = 'admin'
): Promise<SimulationResult> {
  const resp = await fetch(`${API_BASE}/api/v1/oracle/scope/simulate/${id}/apply`, {
    method: 'POST',
    headers: await apiHeaders(),
    body: JSON.stringify({ updated_by: updatedBy }),
  });
  if (!resp.ok) throw new Error(`Failed to apply scope simulation: ${resp.status}`);
  return (await resp.json()) as SimulationResult;
}

export async function approveScopeSimulation(
  id: string,
  approver = 'admin'
): Promise<SimulationResult> {
  const resp = await fetch(`${API_BASE}/api/v1/oracle/scope/simulate/${id}/approve`, {
    method: 'POST',
    headers: await apiHeaders(),
    body: JSON.stringify({ approver }),
  });
  if (!resp.ok) throw new Error(`Failed to approve scope simulation: ${resp.status}`);
  return (await resp.json()) as SimulationResult;
}

export async function rejectScopeSimulation(
  id: string,
  reason = '',
  approver = 'admin'
): Promise<SimulationResult> {
  const resp = await fetch(`${API_BASE}/api/v1/oracle/scope/simulate/${id}/reject`, {
    method: 'POST',
    headers: await apiHeaders(),
    body: JSON.stringify({ approver, reason }),
  });
  if (!resp.ok) throw new Error(`Failed to reject scope simulation: ${resp.status}`);
  return (await resp.json()) as SimulationResult;
}

export interface ScopeAuditDiff {
  added: string[];
  removed: string[];
}

export interface ScopeAuditEvent {
  id: string;
  event_type?: string;
  action?: string;
  request_id?: string | null;
  candidate_request_id?: string | null;
  decision?: string | null;
  merged_into?: string | null;
  actor: string;
  reason: string;
  from_version: number;
  to_version: number;
  changed_at: string | null;
  scope_text_changed: boolean;
  in_scope: ScopeAuditDiff;
  out_of_scope: ScopeAuditDiff;
}

export async function getScopeAuditEvents(limit = 50): Promise<ScopeAuditEvent[]> {
  const resp = await fetch(`${API_BASE}/api/v1/oracle/scope/audit?limit=${limit}`, {
    headers: await apiHeaders(),
  });
  if (!resp.ok) throw new Error(`Failed to load scope audit events: ${resp.status}`);
  return unwrapListResponse<ScopeAuditEvent>(await resp.json());
}

export type ScopeChangeStatus =
  'Draft' | 'Submitted' | 'Under Review' | 'Approved' | 'Rejected' | 'Withdrawn';

export interface ScopeChangeDuplicateCandidate {
  request_id: string;
  status: string;
  similarity: number;
  reasons: string[];
  shared_in_scope: string[];
  shared_out_of_scope: string[];
}

export interface ScopeChangeDuplicateResolution {
  candidate_request_id: string;
  decision: 'dismissed' | 'merged' | string;
  actor: string;
  reason: string;
  decided_at: string;
  merged_into?: string | null;
  audit_event_id?: string;
}

export interface ScopeChangeMergedRequest {
  request_id: string;
  requested_by?: string;
  note?: string;
  merged_at?: string;
  merged_by?: string;
}

export interface ScopeChangeDuplicateResolutionResponse {
  request: ScopeChangeRequestRecord;
  resolution: ScopeChangeDuplicateResolution;
  audit_event_id?: string;
  candidate_request?: ScopeChangeRequestRecord | null;
}

export interface ScopeChangeIntakeConflict {
  kind: string;
  message: string;
  request_id?: string | null;
  entry?: string | null;
  field?: string | null;
  other_field?: string | null;
  feature?: string | null;
  story_ids?: string[];
}

export interface ScopeChangeRequestRecord {
  id: string;
  status: ScopeChangeStatus | string;
  requested_by: string;
  requested_at: string | null;
  note: string;
  base_version: number;
  proposed_scope_text: string;
  proposed_in_scope: string[];
  proposed_out_of_scope: string[];
  reviewer: string | null;
  reviewed_at: string | null;
  review_note: string | null;
  applied_version: number | null;
  created_at?: string;
  updated_at?: string;
  linked_stories?: ScopeChangeLinkedStory[];
  duplicate_candidates?: ScopeChangeDuplicateCandidate[];
  duplicate_resolutions?: ScopeChangeDuplicateResolution[];
  merged_into?: string | null;
  merged_at?: string | null;
  resolution?: string | null;
  merged_requests?: ScopeChangeMergedRequest[];
  conflicts?: ScopeChangeIntakeConflict[];
  submitted_at?: string | null;
  review_started_at?: string | null;
  status_changed_at?: string | null;
  time_in_state_seconds?: number;
  time_in_state_hours?: number;
  status_age_seconds?: number;
  status_age_hours?: number;
  state_durations_seconds?: Record<string, number>;
  total_cycle_seconds?: number;
  sla_hours?: number | null;
  sla_due_at?: string | null;
  sla_status?: 'not_applicable' | 'on_track' | 'overdue' | 'closed';
  seconds_overdue?: number;
  overdue?: boolean;
  escalation_flag?: boolean;
  escalated?: boolean;
}

export interface ScopeChangeLinkedStory {
  identifier: string;
  title?: string;
  url?: string | null;
  priority?: number;
  created_at?: string;
}

export interface ScopeChangeStoryInput {
  title: string;
  description?: string;
  priority?: number;
  acceptance_criteria?: string;
  parent?: string | null;
}

export interface ScopeChangeStoryConversionResponse {
  request: ScopeChangeRequestRecord;
  created: ScopeChangeLinkedStory[];
}

export async function createScopeChangeStories(
  id: string,
  stories: ScopeChangeStoryInput[]
): Promise<ScopeChangeStoryConversionResponse> {
  const resp = await fetch(
    `${API_BASE}/api/v1/oracle/scope/change-requests/${encodeURIComponent(id)}/stories`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(await apiHeaders()) },
      body: JSON.stringify({ stories }),
    }
  );
  if (!resp.ok) {
    let detail: unknown;
    try {
      detail = (await resp.json()).detail;
    } catch {
      detail = null;
    }
    const message =
      typeof detail === 'string'
        ? detail
        : detail &&
            typeof detail === 'object' &&
            'message' in detail &&
            typeof detail.message === 'string'
          ? detail.message
          : `Scope change story creation failed: ${resp.status}`;
    throw new Error(message);
  }
  const data = (await resp.json()) as Partial<ScopeChangeStoryConversionResponse>;
  if (data?.request?.id !== id) throw new Error('Invalid scope change story creation response.');
  return {
    request: data.request,
    created: Array.isArray(data.created) ? data.created : [],
  };
}

export async function resolveScopeChangeDuplicate(
  id: string,
  candidateRequestId: string,
  action: 'dismiss' | 'merge',
  options?: { actor?: string; reason?: string }
): Promise<ScopeChangeDuplicateResolutionResponse> {
  const resp = await fetch(
    `${API_BASE}/api/v1/oracle/scope/change-requests/${encodeURIComponent(id)}/duplicate-flags/${encodeURIComponent(candidateRequestId)}/${action}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(await apiHeaders()) },
      body: JSON.stringify({ actor: options?.actor ?? 'admin', reason: options?.reason ?? '' }),
    }
  );
  if (!resp.ok) {
    let detail: unknown;
    try {
      detail = (await resp.json()).detail;
    } catch {
      detail = null;
    }
    const message =
      typeof detail === 'string'
        ? detail
        : detail &&
            typeof detail === 'object' &&
            'message' in detail &&
            typeof detail.message === 'string'
          ? detail.message
          : `Duplicate flag resolution failed: ${resp.status}`;
    throw new Error(message);
  }
  const data = (await resp.json()) as Partial<ScopeChangeDuplicateResolutionResponse>;
  if (typeof data?.request?.id !== 'string')
    throw new Error('Duplicate flag resolution returned no request');
  if (!data.resolution) throw new Error('Duplicate flag resolution returned no decision');
  return {
    request: data.request,
    resolution: data.resolution,
    audit_event_id: typeof data.audit_event_id === 'string' ? data.audit_event_id : undefined,
    candidate_request: data.candidate_request ?? null,
  };
}

export interface ScopeDecisionRecord {
  id: string;
  request_id: string;
  reviewer: string;
  timestamp: string;
  decision: string;
  rationale: string;
  from_status?: string;
  to_status?: string;
}

export interface ScopeChangeTransitionResponse {
  request: ScopeChangeRequestRecord;
  decision: ScopeDecisionRecord | null;
  applied: boolean;
  error: string | null;
}

export interface ScopeImpactRollup {
  feature: string;
  done: number;
  total: number;
  affected_story_ids: string[];
  effect: string;
}

export interface ScopeImpactRoute {
  key: string;
  label: string;
  affected: boolean;
  reason: string;
}

export interface ScopeImpactConsumer {
  name: string;
  affected: boolean;
  reason: string;
}

export interface ScopeImpactAllocationProfile {
  name: string;
  target_pct: number;
  current_count: number;
  current_pct: number;
  affected_count: number;
  projected_count: number;
  projected_pct: number;
  delta_pct: number;
  over_allocated: boolean;
}

export interface ScopeImpactAllocation {
  total_active_stories: number;
  untagged_active_count: number;
  projected_active_stories: number;
  untagged_projected_count: number;
  profiles: ScopeImpactAllocationProfile[];
}

export interface ScopeImpactActiveSprint {
  total_stories: number;
  affected_count: number;
  affected_story_ids: string[];
  remaining_capacity: number;
  capacity_after_pct: number;
  states: Record<string, number>;
}

export interface ScopeImpactWarning {
  kind: string;
  message: string;
  feature: string | null;
  profile: string | null;
  story_ids: string[];
  target_pct: number | null;
  projected_pct: number | null;
}

export interface ScopeImpactPreview {
  request_id: string;
  base_version: number;
  rollups: ScopeImpactRollup[];
  intent_routes: ScopeImpactRoute[];
  downstream_consumers: ScopeImpactConsumer[];
  allocation_impact: ScopeImpactAllocation | null;
  active_sprint: ScopeImpactActiveSprint | null;
  warnings: ScopeImpactWarning[];
  computed_at: string;
}

export async function getScopeChangeImpact(id: string): Promise<ScopeImpactPreview> {
  const resp = await fetch(
    `${API_BASE}/api/v1/oracle/scope/change-requests/${encodeURIComponent(id)}/impact`,
    { headers: await apiHeaders() }
  );
  if (!resp.ok) throw new Error(`Scope change impact fetch failed: ${resp.status}`);
  return (await resp.json()) as ScopeImpactPreview;
}

export class ScopeTransitionError extends Error {
  status: number;
  allowedTransitions: string[];

  constructor(message: string, status: number, allowedTransitions: string[] = []) {
    super(message);
    this.name = 'ScopeTransitionError';
    this.status = status;
    this.allowedTransitions = allowedTransitions;
  }
}

export async function listScopeChangeRequests(): Promise<ScopeChangeRequestRecord[]> {
  const resp = await fetch(`${API_BASE}/api/v1/oracle/scope/change-requests`, {
    headers: await apiHeaders(),
  });
  if (!resp.ok) throw new Error(`Scope change requests fetch failed: ${resp.status}`);
  return unwrapListResponse<ScopeChangeRequestRecord>(await resp.json());
}

export async function getScopeChangeRequest(id: string): Promise<ScopeChangeRequestRecord> {
  const resp = await fetch(
    `${API_BASE}/api/v1/oracle/scope/change-requests/${encodeURIComponent(id)}`,
    { headers: await apiHeaders() }
  );
  if (!resp.ok) throw new Error(`Scope change request fetch failed: ${resp.status}`);
  return (await resp.json()) as ScopeChangeRequestRecord;
}

export async function getScopeChangeDecisions(id: string): Promise<ScopeDecisionRecord[]> {
  const resp = await fetch(
    `${API_BASE}/api/v1/oracle/scope/change-requests/${encodeURIComponent(id)}/decisions`,
    { headers: await apiHeaders() }
  );
  if (!resp.ok) throw new Error(`Scope change decisions fetch failed: ${resp.status}`);
  return unwrapListResponse<ScopeDecisionRecord>(await resp.json());
}

export async function transitionScopeChangeRequest(
  id: string,
  input: { to_status: string; reviewer?: string; rationale?: string }
): Promise<ScopeChangeTransitionResponse> {
  const resp = await fetch(
    `${API_BASE}/api/v1/oracle/scope/change-requests/${encodeURIComponent(id)}/transition`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(await apiHeaders()) },
      body: JSON.stringify(input),
    }
  );
  if (!resp.ok) {
    let detail: unknown;
    try {
      detail = (await resp.json()).detail;
    } catch {
      detail = null;
    }
    const objectDetail =
      detail && typeof detail === 'object' ? (detail as Record<string, unknown>) : null;
    const allowedTransitions =
      objectDetail && Array.isArray(objectDetail.allowed_transitions)
        ? objectDetail.allowed_transitions.filter(
            (value): value is string => typeof value === 'string'
          )
        : [];
    const message =
      typeof detail === 'string'
        ? detail
        : objectDetail && typeof objectDetail.message === 'string'
          ? objectDetail.message
          : `Scope change transition failed: ${resp.status}`;
    throw new ScopeTransitionError(message, resp.status, allowedTransitions);
  }
  const data = (await resp.json()) as Partial<ScopeChangeTransitionResponse>;
  return {
    request: data.request as ScopeChangeRequestRecord,
    decision: data.decision ?? null,
    applied: data.applied !== false,
    error: data.error ?? null,
  };
}

export interface ScopeProfileBusinessIntent {
  product: string;
  audience: string;
  goals: string[];
  outcomes: string[];
}

export interface ScopeProfile {
  name: string;
  label: string;
  scope_text: string;
  in_scope: string[];
  out_of_scope: string[];
  business_intent?: ScopeProfileBusinessIntent;
  created_at: string | null;
  updated_at: string | null;
  last_applied_at?: string | null;
  last_applied_by?: string | null;
  oracle_query_count?: number;
  po_pick_count?: number;
}

export interface ScopeProfileTimelineEvent {
  id: string;
  profile: string;
  action: string;
  kind: string;
  actor: string;
  timestamp: string | null;
  summary: string;
  reason: string;
  from_version: number;
  to_version: number;
  scope_text_changed: boolean;
  audit_ref: string | null;
}

export interface ScopeProfileTimelineResponse {
  profile: string;
  items: ScopeProfileTimelineEvent[];
  audit_url: string;
}

export interface ScopeProfileHealthWarning {
  kind: string;
  reference: string;
  field: string;
  message: string;
}

export interface ScopeProfileHealthProfile {
  name: string;
  label: string;
  healthy: boolean;
  warnings: ScopeProfileHealthWarning[];
}

export interface ScopeProfileHealthResponse {
  profiles: ScopeProfileHealthProfile[];
  total_warnings: number;
  checked_at: string | null;
  error: string | null;
}

export interface ScopeProfileDrift {
  name: string;
  label: string;
  drifted: boolean;
  dormant_features: { feature: string }[];
  out_of_scope_stories: { identifier: string; feature: string }[];
}

export interface ScopeProfileDriftResponse {
  profiles: ScopeProfileDrift[];
  total_classified_stories: number;
  error: string | null;
}

export interface ScopeAllocations {
  admin: number;
  vimalmenon: number;
  completeautomate: number;
}

export interface ScopeProfileListResponse extends ListResponse<ScopeProfile> {
  active_profile: string;
  allocations: ScopeAllocations;
}

export interface ScopeProfileState {
  profiles: ScopeProfile[];
  activeProfile: string;
  allocations: ScopeAllocations;
}

export interface ScopeQuotaProfile {
  name: string;
  target_pct: number;
  actual_pct: number;
  actual_count: number;
  delta_pct: number;
  on_target: boolean;
}

export interface ScopeQuotaResponse {
  window_days: number;
  tolerance_pct: number;
  total_stories: number;
  profiles: ScopeQuotaProfile[];
  untagged_count: number;
  untagged_pct: number;
}

export interface ScopeProfileActivateResponse {
  active_profile: string;
  scope_version: number;
  profile: ScopeProfile;
}

export interface ScopeActivationSnapshot {
  scope_text: string;
  in_scope: string[];
  out_of_scope: string[];
}

export interface ScopeActivationDiff {
  changed: boolean;
  scope_text_changed: boolean;
  scope_text_unified: string;
  in_scope_added: string[];
  in_scope_removed: string[];
  out_of_scope_added: string[];
  out_of_scope_removed: string[];
}

export interface ScopeProfileActivationPreview {
  profile: string;
  label: string;
  requires_confirmation: boolean;
  already_active: boolean;
  current_version: number;
  current_scope: ScopeActivationSnapshot;
  proposed_scope: ScopeActivationSnapshot;
  diff: ScopeActivationDiff;
  diff_hash: string;
}

export interface ScopeProfileActivateRequest {
  confirm?: boolean;
  diff_hash?: string;
}

export class ScopeActivationConfirmationError extends Error {
  readonly preview: ScopeProfileActivationPreview | null;
  readonly stale: boolean;

  constructor(message: string, preview: ScopeProfileActivationPreview | null, stale: boolean) {
    super(message);
    this.name = 'ScopeActivationConfirmationError';
    this.preview = preview;
    this.stale = stale;
  }
}

export async function getScopeProfileState(): Promise<ScopeProfileState> {
  const resp = await fetch(`${API_BASE}/api/v1/oracle/scope/profiles`, {
    headers: await apiHeaders(),
  });
  if (!resp.ok) throw new Error(`Failed to load scope profiles: ${resp.status}`);
  const data = (await resp.json()) as Partial<ScopeProfileListResponse>;
  return {
    profiles: unwrapListResponse<ScopeProfile>(data),
    activeProfile: data.active_profile ?? '',
    allocations: data.allocations ?? { admin: 0, vimalmenon: 0, completeautomate: 0 },
  };
}

export async function listProfiles(): Promise<ScopeProfile[]> {
  const state = await getScopeProfileState();
  return state.profiles;
}

export interface ProfileProgressCitation {
  kind: 'story' | 'epic' | 'pr';
  identifier?: string;
  title?: string;
  state?: string;
  url?: string;
}

export interface ProfileProgressCounts {
  done: number;
  total: number;
  features: { feature: string; done: number; total: number }[];
}

interface ProfileProgressStory {
  identifier: string;
  title: string;
  state: string;
  url?: string;
}

export interface ProfileProgressFeedItem {
  profile: string;
  generated_at: string;
  rollup_available: boolean;
  rollup_stale: boolean;
  counts: ProfileProgressCounts | null;
  moved: (ProfileProgressStory & { completed_at?: string })[];
  blocked: (ProfileProgressStory & { blocked_by?: string[] })[];
  next: (ProfileProgressStory & { priority?: string | number })[];
  summary: string;
  citations: ProfileProgressCitation[];
  fingerprint?: string;
}

export interface ProfileProgressFeedResponse {
  items: ProfileProgressFeedItem[];
  latest: ProfileProgressFeedItem | null;
}

export interface ProfileProgressAnswer {
  profile: string;
  question: string;
  grounded: boolean;
  rollup_available: boolean;
  rollup_stale: boolean;
  counts: ProfileProgressCounts | null;
  answer: string;
  citations: ProfileProgressCitation[];
  feed: ProfileProgressFeedItem | null;
  error?: 'rollup_unavailable';
}

function profileProgressUrl(profile: string): string {
  return `${API_BASE}/api/v1/oracle/scope/profiles/${encodeURIComponent(profile)}/progress`;
}

export async function getProfileProgressFeed(
  profile: string,
  limit = 10
): Promise<ProfileProgressFeedResponse> {
  const resp = await fetch(`${profileProgressUrl(profile)}/feed?limit=${limit}`, {
    headers: await apiHeaders(),
  });
  if (!resp.ok) throw new Error(`Profile progress feed fetch failed: ${resp.status}`);
  const payload = (await resp.json()) as {
    items?: unknown;
    latest?: ProfileProgressFeedItem | null;
  };
  return {
    items: unwrapListResponse<ProfileProgressFeedItem>(payload?.items ?? payload),
    latest: payload?.latest ?? null,
  };
}

export async function recordProfileProgressFeed(profile: string): Promise<ProfileProgressFeedItem> {
  const resp = await fetch(`${profileProgressUrl(profile)}/feed`, {
    method: 'POST',
    headers: await apiHeaders(),
  });
  if (!resp.ok) throw new Error(`Profile progress feed update failed: ${resp.status}`);
  return (await resp.json()) as ProfileProgressFeedItem;
}

export async function askProfileProgress(
  profile: string,
  question: string
): Promise<ProfileProgressAnswer> {
  const resp = await fetch(`${profileProgressUrl(profile)}/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(await apiHeaders()) },
    body: JSON.stringify({ question }),
  });
  if (!resp.ok) {
    const payload = (await resp.json().catch(() => null)) as { detail?: unknown } | null;
    const detail = payload?.detail;
    throw new Error(
      typeof detail === 'string' && detail.trim()
        ? detail
        : `Profile progress chat failed: ${resp.status}`
    );
  }
  return (await resp.json()) as ProfileProgressAnswer;
}

export async function getProfileTimeline(
  name: string,
  limit = 50
): Promise<ScopeProfileTimelineEvent[]> {
  const resp = await fetch(
    `${API_BASE}/api/v1/oracle/scope/profiles/${encodeURIComponent(name)}/timeline?limit=${limit}`,
    {
      method: 'GET',
      headers: await apiHeaders(),
    }
  );
  if (!resp.ok) throw new Error(`Failed to load profile history: ${resp.status}`);
  return unwrapListResponse<ScopeProfileTimelineEvent>(await resp.json());
}

export async function getProfilesDrift(): Promise<ScopeProfileDriftResponse> {
  const resp = await fetch(`${API_BASE}/api/v1/oracle/scope/profiles/drift`, {
    headers: await apiHeaders(),
  });
  if (!resp.ok) throw new Error(`Failed to load scope profile drift: ${resp.status}`);
  return (await resp.json()) as ScopeProfileDriftResponse;
}

export async function getProfilesHealth(): Promise<ScopeProfileHealthResponse> {
  const resp = await fetch(`${API_BASE}/api/v1/oracle/scope/profiles/health`, {
    headers: await apiHeaders(),
  });
  if (!resp.ok) throw new Error(`Failed to load scope profile health: ${resp.status}`);
  return (await resp.json()) as ScopeProfileHealthResponse;
}

export async function getScopeQuota(): Promise<ScopeQuotaResponse> {
  const resp = await fetch(`${API_BASE}/api/v1/oracle/scope/profiles/quota`, {
    method: 'GET',
    headers: await apiHeaders(),
  });
  if (!resp.ok) throw new Error(`Failed to load allocation quota: ${resp.status}`);
  return (await resp.json()) as ScopeQuotaResponse;
}

export async function previewProfileActivation(
  name: string
): Promise<ScopeProfileActivationPreview> {
  const resp = await fetch(
    `${API_BASE}/api/v1/oracle/scope/profiles/${encodeURIComponent(name)}/activation-preview`,
    { method: 'GET', headers: await apiHeaders() }
  );
  if (!resp.ok) throw new Error(`Failed to load activation preview: ${resp.status}`);
  return (await resp.json()) as ScopeProfileActivationPreview;
}

export async function activateProfile(
  name: string,
  request?: ScopeProfileActivateRequest
): Promise<ScopeProfileActivateResponse> {
  const resp = await fetch(
    `${API_BASE}/api/v1/oracle/scope/profiles/${encodeURIComponent(name)}/activate`,
    {
      method: 'POST',
      headers: await apiHeaders(),
      ...(request === undefined ? {} : { body: JSON.stringify(request) }),
    }
  );
  if (!resp.ok) {
    try {
      const data = (await resp.json()) as {
        detail?: {
          message?: unknown;
          stale?: unknown;
          preview?: ScopeProfileActivationPreview;
        };
      };
      const detail = data?.detail;
      if (detail?.preview && typeof detail.preview === 'object') {
        throw new ScopeActivationConfirmationError(
          typeof detail.message === 'string'
            ? detail.message
            : 'Confirmation is required to activate this scope profile.',
          detail.preview,
          Boolean(detail.stale)
        );
      }
    } catch (error) {
      if (error instanceof ScopeActivationConfirmationError) throw error;
    }
    throw new Error(`Failed to activate scope profile: ${resp.status}`);
  }
  return (await resp.json()) as ScopeProfileActivateResponse;
}

export async function updateAllocations(allocations: ScopeAllocations): Promise<ScopeAllocations> {
  const resp = await fetch(`${API_BASE}/api/v1/oracle/scope/profiles/allocations`, {
    method: 'PUT',
    headers: await apiHeaders(),
    body: JSON.stringify(allocations),
  });
  if (!resp.ok) {
    throw await parseScopeError(resp, `Failed to update allocations: ${resp.status}`);
  }
  return (await resp.json()) as ScopeAllocations;
}

export interface ScopeProfileCreateRequest {
  name: string;
  label?: string;
  scope_text?: string;
  in_scope?: string[];
  out_of_scope?: string[];
  business_intent?: ScopeProfileBusinessIntent;
}

export interface ScopeProfileUpdateRequest {
  label?: string;
  scope_text?: string;
  in_scope?: string[];
  out_of_scope?: string[];
  business_intent?: ScopeProfileBusinessIntent;
  expected_version?: number;
}

export async function createProfile(request: ScopeProfileCreateRequest): Promise<ScopeProfile> {
  const resp = await fetch(`${API_BASE}/api/v1/oracle/scope/profiles`, {
    method: 'POST',
    headers: await apiHeaders(),
    body: JSON.stringify(request),
  });
  if (!resp.ok) {
    throw await parseScopeError(resp, `Failed to create scope profile: ${resp.status}`);
  }
  return (await resp.json()) as ScopeProfile;
}

export async function updateProfile(
  name: string,
  request: ScopeProfileUpdateRequest
): Promise<ScopeProfile> {
  const resp = await fetch(`${API_BASE}/api/v1/oracle/scope/profiles/${encodeURIComponent(name)}`, {
    method: 'PUT',
    headers: await apiHeaders(),
    body: JSON.stringify(request),
  });
  if (!resp.ok) {
    throw await parseScopeError(resp, `Failed to update scope profile: ${resp.status}`);
  }
  return (await resp.json()) as ScopeProfile;
}

export interface AllocationProposal {
  id: string;
  status: string;
  proposed: ScopeAllocations;
  current: ScopeAllocations;
  rationale: string;
  signal_snapshot: Record<string, unknown>;
  actor: string;
  created_at: string;
  updated_at: string | null;
}

export interface AllocationProposalListResponse {
  items: AllocationProposal[];
}

export async function listAllocationProposals(): Promise<AllocationProposal[]> {
  const resp = await fetch(`${API_BASE}/api/v1/oracle/scope/profiles/allocations/proposals`, {
    headers: await apiHeaders(),
  });
  if (!resp.ok) {
    throw await parseScopeError(resp, `Failed to load allocation proposals: ${resp.status}`);
  }
  return unwrapListResponse<AllocationProposal>(await resp.json());
}

export async function applyAllocationProposal(id: string): Promise<AllocationProposal> {
  const resp = await fetch(
    `${API_BASE}/api/v1/oracle/scope/profiles/allocations/proposals/${encodeURIComponent(id)}/apply`,
    {
      method: 'POST',
      headers: await apiHeaders(),
    }
  );
  if (!resp.ok) {
    throw await parseScopeError(resp, `Failed to apply allocation proposal: ${resp.status}`);
  }
  return (await resp.json()) as AllocationProposal;
}

export async function rejectAllocationProposal(id: string): Promise<AllocationProposal> {
  const resp = await fetch(
    `${API_BASE}/api/v1/oracle/scope/profiles/allocations/proposals/${encodeURIComponent(id)}/reject`,
    {
      method: 'POST',
      headers: await apiHeaders(),
    }
  );
  if (!resp.ok) {
    throw await parseScopeError(resp, `Failed to reject allocation proposal: ${resp.status}`);
  }
  return (await resp.json()) as AllocationProposal;
}

export interface ScopeProfileCloneRequest {
  name: string;
  label?: string;
}

export async function cloneProfile(
  sourceName: string,
  request: ScopeProfileCloneRequest
): Promise<ScopeProfile> {
  const resp = await fetch(
    `${API_BASE}/api/v1/oracle/scope/profiles/${encodeURIComponent(sourceName)}/clone`,
    {
      method: 'POST',
      headers: await apiHeaders(),
      body: JSON.stringify(request),
    }
  );
  if (!resp.ok) {
    throw await parseScopeError(resp, `Failed to clone scope profile: ${resp.status}`);
  }
  return (await resp.json()) as ScopeProfile;
}

export interface OracleParameter {
  key: string;
  label: string;
  value: string;
  description: string;
  kind: string;
  read_only: boolean;
  updated_at: string | null;
  updated_by: string;
}

export interface OracleParameterVersion {
  version: number;
  label: string;
  value: string;
  description: string;
  kind: string;
  updated_at: string | null;
  updated_by: string;
  is_current: boolean;
}

export const RISK_APPETITE_VALUES = ['conservative', 'balanced', 'aggressive'] as const;

export async function getOracleParameters(): Promise<OracleParameter[]> {
  const resp = await fetch(`${API_BASE}/api/v1/oracle/parameters`, {
    headers: await apiHeaders(),
  });
  if (!resp.ok) throw new Error(`Failed to load Oracle parameters: ${resp.status}`);
  return unwrapListResponse<OracleParameter>(await resp.json());
}

export async function updateOracleParameter(key: string, value: string): Promise<OracleParameter> {
  const resp = await fetch(`${API_BASE}/api/v1/oracle/parameters/${encodeURIComponent(key)}`, {
    method: 'PUT',
    headers: await apiHeaders(),
    body: JSON.stringify({ value }),
  });
  if (!resp.ok) throw new Error(`Failed to update Oracle parameter: ${resp.status}`);
  return (await resp.json()) as OracleParameter;
}

export async function rollbackParameter(key: string, version: number): Promise<OracleParameter> {
  const resp = await fetch(
    `${API_BASE}/api/v1/oracle/parameters/${encodeURIComponent(key)}/rollback`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(await apiHeaders()) },
      body: JSON.stringify({ version }),
    }
  );
  if (!resp.ok) throw new Error(`Failed to rollback Oracle parameter: ${resp.status}`);
  return (await resp.json()) as OracleParameter;
}

export async function getOracleParameterVersions(key: string): Promise<OracleParameterVersion[]> {
  const resp = await fetch(
    `${API_BASE}/api/v1/oracle/parameters/${encodeURIComponent(key)}/versions`,
    { headers: await apiHeaders() }
  );
  if (!resp.ok) throw new Error(`Failed to load Oracle parameter history: ${resp.status}`);
  return unwrapListResponse<OracleParameterVersion>(await resp.json());
}
