import { useCallback, useEffect, useMemo, useState } from 'react';
import { useActiveProfile } from './activeProfile';
import { API_BASE, apiHeaders, withProfileQuery } from './helios';

export interface AgentSkillSummaryItem {
  id: string;
  name: string;
  description?: string | null;
  scope: 'profile_role' | 'role' | 'profile' | 'shared';
  scope_id?: string | null;
  profile_id?: string | null;
  agent_id?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
  version?: number | null;
  digest_run_id?: string | null;
  source?: string | null;
  scope_key?: string | null;
  source_scope_key?: string | null;
  source_agent?: string | null;
}

export interface AgentSkillSummary {
  agent_id: string;
  profile_id: string;
  profile: string;
  created: AgentSkillSummaryItem[];
  enhanced: Record<string, AgentSkillSummaryItem[]>;
  shared: AgentSkillSummaryItem[];
  inherited: AgentSkillSummaryItem[];
  counts: Record<'created' | 'enhanced' | 'shared' | 'inherited', number>;
  kill_switch: Record<string, unknown>;
  kill_switch_state?: Record<string, unknown>;
  disabled?: boolean;
  disabled_by?: string | null;
  kill_switch_disabled?: boolean;
  last_digest_run_id?: string;
  digest_run_id?: string;
  precedence?: string[];
}

export interface AgentObjective {
  text: string;
  metric?: string | null;
  source?: string;
  responsibility?: string | null;
  profile?: string;
}

export interface AgentObjectivesResponse {
  agent_id: string;
  role_id: string;
  agent_name: string;
  role: string;
  profile: string;
  profile_id: string;
  source: string;
  objectives?: AgentObjective[] | null;
  items?: AgentObjective[] | null;
  version?: number | null;
  created_at?: string | null;
  created_by?: string | null;
  updated_at?: string | null;
  updated_by?: string | null;
  history?: unknown[];
  responsibilities: string[];
  intent?: string | null;
  business_intent?: string | null;
  derived?: boolean;
  stored?: boolean;
}

interface AgentSkillsData {
  summary: AgentSkillSummary | null;
  objectives: AgentObjectivesResponse | null;
  loading: boolean;
  error: string | null;
}

export interface AgentSkillsState extends AgentSkillsData {
  data: { summary: AgentSkillSummary | null; objectives: AgentObjectivesResponse | null };
  skillSummary: AgentSkillSummary | null;
  agentObjectives: AgentObjectivesResponse | null;
  profile: string;
  reload: () => void;
  refetch: () => void;
  retry: () => void;
}

export async function getAgentSkillSummary(
  agentId: string,
  profile?: string | null
): Promise<AgentSkillSummary> {
  const resp = await fetch(
    withProfileQuery(
      `${API_BASE}/api/v1/agent-skills/${encodeURIComponent(agentId)}/summary`,
      profile
    ),
    { headers: await apiHeaders() }
  );
  if (!resp.ok) throw new Error(`Unable to load agent skill summary (${resp.status})`);
  return resp.json();
}

export async function getAgentObjectives(
  agentId: string,
  profile?: string | null
): Promise<AgentObjectivesResponse> {
  const resp = await fetch(
    withProfileQuery(`${API_BASE}/api/v1/agent-objectives/${encodeURIComponent(agentId)}`, profile),
    { headers: await apiHeaders() }
  );
  if (!resp.ok) throw new Error(`Unable to load agent objectives (${resp.status})`);
  return resp.json();
}

export function useAgentSkillsForProfile(
  agentId: string | null | undefined,
  profile: string | null | undefined,
  { enabled = true }: { enabled?: boolean } = {}
): AgentSkillsState {
  const [nonce, setNonce] = useState(0);
  const reload = useCallback(() => setNonce((value) => value + 1), []);
  const request = useMemo(
    () => (enabled && agentId ? { agentId, profile, nonce } : null),
    [agentId, profile, enabled, nonce]
  );
  const [result, setResult] = useState<{
    request: NonNullable<typeof request>;
    data: AgentSkillsData;
  } | null>(null);

  useEffect(() => {
    if (!request) return;
    let active = true;
    Promise.all([
      getAgentSkillSummary(request.agentId, request.profile),
      getAgentObjectives(request.agentId, request.profile),
    ]).then(
      ([summary, objectives]) => {
        if (active)
          setResult({ request, data: { summary, objectives, loading: false, error: null } });
      },
      (err: unknown) => {
        if (active) {
          setResult({
            request,
            data: {
              summary: null,
              objectives: null,
              loading: false,
              error: err instanceof Error ? err.message : 'Unable to load agent skills.',
            },
          });
        }
      }
    );
    return () => {
      active = false;
    };
  }, [request]);

  const data =
    result?.request === request
      ? result.data
      : { summary: null, objectives: null, loading: Boolean(request), error: null };
  return {
    ...data,
    data: { summary: data.summary, objectives: data.objectives },
    skillSummary: data.summary,
    agentObjectives: data.objectives,
    profile: profile ?? '',
    reload,
    refetch: reload,
    retry: reload,
  };
}

export function useAgentSkills(agentId: string | null | undefined): AgentSkillsState {
  const { activeProfile, loading } = useActiveProfile();
  const state = useAgentSkillsForProfile(agentId, activeProfile || undefined, {
    enabled: !loading || Boolean(activeProfile),
  });
  if (loading && !activeProfile) {
    return {
      ...state,
      summary: null,
      objectives: null,
      data: { summary: null, objectives: null },
      skillSummary: null,
      agentObjectives: null,
      loading: Boolean(agentId),
      error: null,
    };
  }
  return state;
}

export const useAgentSkillSummary = useAgentSkills;
export const useAgentSkillsAndObjectives = useAgentSkills;
export const useAgentProfileSummary = useAgentSkills;
export const useAgentSkillsSummary = useAgentSkills;
export const useAgentMemberSkills = useAgentSkills;
