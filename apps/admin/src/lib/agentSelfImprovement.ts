import { API_BASE, apiHeaders } from './helios';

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
}

export async function getAgentSelfImprovementSummary(): Promise<AgentSelfImprovementSummary> {
  const resp = await fetch(`${API_BASE}/api/v1/agent-self-improvement/summary`, {
    method: 'GET',
    headers: await apiHeaders(),
  });
  if (!resp.ok) {
    throw new Error(`Unable to load agent self-improvement summary (${resp.status})`);
  }
  return (await resp.json()) as AgentSelfImprovementSummary;
}
