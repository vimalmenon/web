import { API_BASE, apiHeaders } from './helios';
import type { VitestSummaryData } from '../components/VitestSummary';

export interface AgentAcceptancePoint {
  date: string;
  accepted: number;
  rejected: number;
  feedback_total: number;
  acceptance_rate: number | null;
}

export interface AgentSelfImprovementAlert {
  kind: string;
  agent_id: string;
  severity: string;
  message: string;
  value?: number | null;
  limit?: number | null;
}

export interface AgentSelfImprovementRow {
  agent_id: string;
  acceptance_rate: number | null;
  accepted: number;
  rejected: number;
  feedback_total: number;
  total_outcomes: number;
  history: AgentAcceptancePoint[];
  lesson_count: number;
  retired_lesson_count: number;
  total_lessons: number;
  lesson_cap: number;
  lesson_set_over_cap: boolean;
  digest_success: boolean;
  digest_last_status: string;
  digest_last_run_at: string | null;
  digest_last_success_at: string | null;
  digest_last_error: string;
  digest_stale: boolean;
}

export interface AgentSelfImprovementSummary {
  generated_at: string;
  history_days: number;
  lesson_cap: number;
  agent_count: number;
  agents: AgentSelfImprovementRow[];
  digest_job: {
    last_run_at: string | null;
    last_status: string;
    last_success_at: string | null;
    last_error: string;
    stale: boolean;
    stale_hours: number;
  };
  alerts: AgentSelfImprovementAlert[];
  errors: string[];
  vitest_summary?: VitestSummaryData | null;
  vitestSummary?: VitestSummaryData | null;
}

export interface AgentOutcome {
  id: string;
  agent_id: string;
  source: string;
  signal: string;
  story_id: string | null;
  timestamp: string;
  evidence: string;
  evidence_url: string | null;
  evidence_links: string[];
  details: Record<string, unknown>;
}

export interface AgentLesson {
  id: string;
  agent_id: string;
  text: string;
  source_outcome_id: string;
  evidence: string;
  provenance: Record<string, string>;
  created_at: string;
  hit_count: number;
  status: 'active' | 'retired';
  retired_at: string | null;
  scope: 'profile' | 'role' | 'shared';
  scope_id: string;
  profile_id: string;
  evidence_count: number;
  version: number;
  updated_at: string;
  approvals: unknown[];
  history: unknown[];
}

export interface AgentLessonScopeGroup {
  scope: 'profile' | 'role' | 'shared';
  scope_id: string;
  rank: number;
  items: AgentLesson[];
}

export interface AgentLessonPrecedence {
  agent_id: string;
  profile_id?: string | null;
  precedence: string[];
  groups: AgentLessonScopeGroup[];
  items: AgentLesson[];
}

export async function getAgentSelfImprovementSummary(
  agentId?: string
): Promise<AgentSelfImprovementSummary> {
  const query = agentId ? `?agents=${encodeURIComponent(agentId)}` : '';
  const resp = await fetch(`${API_BASE}/api/v1/agent-self-improvement/summary${query}`, {
    method: 'GET',
    headers: await apiHeaders(),
  });
  if (!resp.ok) {
    throw new Error(`Unable to load agent self-improvement summary (${resp.status})`);
  }
  return (await resp.json()) as AgentSelfImprovementSummary;
}

export async function getAgentOutcomes(agentId: string, limit = 20): Promise<AgentOutcome[]> {
  const resp = await fetch(
    `${API_BASE}/api/v1/agent-outcomes/${encodeURIComponent(agentId)}?limit=${limit}`,
    {
      method: 'GET',
      headers: await apiHeaders(),
    }
  );
  if (!resp.ok) {
    throw new Error(`Unable to load agent outcomes (${resp.status})`);
  }
  const body = (await resp.json()) as { items?: AgentOutcome[] };
  return Array.isArray(body.items) ? body.items : [];
}

export async function getAgentLessons(agentId: string): Promise<AgentLesson[]> {
  const resp = await fetch(`${API_BASE}/api/v1/agent-lessons/${encodeURIComponent(agentId)}`, {
    method: 'GET',
    headers: await apiHeaders(),
  });
  if (!resp.ok) {
    throw new Error(`Unable to load agent lessons (${resp.status})`);
  }
  const body = (await resp.json()) as { items?: AgentLesson[] };
  return Array.isArray(body.items) ? body.items : [];
}

export async function getAgentLessonPrecedence(
  agentId: string,
  profileId?: string
): Promise<AgentLessonPrecedence> {
  const query = profileId ? `?profile_id=${encodeURIComponent(profileId)}` : '';
  const resp = await fetch(
    `${API_BASE}/api/v1/agent-lessons/${encodeURIComponent(agentId)}/precedence${query}`,
    { headers: await apiHeaders() }
  );
  if (!resp.ok) {
    throw new Error(`Unable to load agent lesson precedence (${resp.status})`);
  }
  return (await resp.json()) as AgentLessonPrecedence;
}

export async function retireAgentLesson(agentId: string, lessonId: string): Promise<AgentLesson> {
  const resp = await fetch(
    `${API_BASE}/api/v1/agent-lessons/${encodeURIComponent(agentId)}/${encodeURIComponent(lessonId)}/retire`,
    {
      method: 'POST',
      headers: await apiHeaders(),
    }
  );
  if (!resp.ok) {
    throw new Error(`Unable to retire lesson (${resp.status})`);
  }
  return (await resp.json()) as AgentLesson;
}
