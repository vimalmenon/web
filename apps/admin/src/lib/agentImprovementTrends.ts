import { API_BASE, apiHeaders } from './helios';
import { profileFeatureSet, type PageProfileScope } from './profileScope';

export type ImprovementTrendRange = 'days' | 'weeks' | 'months';

export interface AgentImprovementBucket {
  label: string;
  start: string;
  end: string;
  accepted: number;
  rejected: number;
  correct: number;
  incorrect: number;
  feedback_total: number;
  success_total: number;
  success_rate: number | null;
  outcome_quality_score: number | null;
  suggestions_made: number;
  suggestions_cumulative: number;
  lessons_learned: number;
  lessons_cumulative: number;
  objectives_met: number;
}

export interface AgentImprovementLesson {
  id: string;
  text: string;
  status: string;
  created_at: string | null;
  retired_at: string | null;
  hit_count: number;
}

export interface AgentImprovementSuggestion {
  id: string;
  source: string;
  signal: string;
  timestamp: string | null;
  evidence: string;
}

export interface AgentImprovementObjective {
  text: string;
  metric: string | null;
  source: string;
  met: boolean;
}

export interface AgentRoleMetric {
  key: string;
  label: string;
  description?: string;
  unit?: string;
  value: number;
}

export interface AgentImprovementTrendItem {
  agent_id: string;
  profile: string | null;
  role_metric: AgentRoleMetric;
  metrics: Record<string, unknown>;
  success_rate: number | null;
  outcome_quality_score: number | null;
  lessons_applied: number;
  objectives_met: number;
  objectives_total: number;
  objectives: AgentImprovementObjective[];
  lessons: AgentImprovementLesson[];
  suggestions: AgentImprovementSuggestion[];
  suggestion_count: number;
  buckets: AgentImprovementBucket[];
}

export interface AgentImprovementTrends {
  generated_at: string;
  range: ImprovementTrendRange;
  bucket_unit: 'day' | 'week' | 'month';
  period_count: number;
  profile: string | null;
  enabled_agents: string[];
  agent_count: number;
  total: number;
  items: AgentImprovementTrendItem[];
  errors: string[];
}

export interface AgentImprovementTrendsOptions {
  range?: ImprovementTrendRange;
  profile?: string;
  agents?: string[];
}

export async function getAgentImprovementTrends(
  options: AgentImprovementTrendsOptions = {}
): Promise<AgentImprovementTrends> {
  const range = options.range ?? 'weeks';
  const params = new URLSearchParams({ range });
  if (options.profile) params.set('profile', options.profile);
  if (options.agents?.length) params.set('agents', options.agents.join(','));
  const resp = await fetch(
    `${API_BASE}/api/v1/agent-self-improvement/trends?${params.toString()}`,
    {
      method: 'GET',
      headers: await apiHeaders(),
    }
  );
  if (!resp.ok) {
    throw new Error(`Unable to load agent improvement trends (${resp.status})`);
  }
  return (await resp.json()) as AgentImprovementTrends;
}

export const AGENT_PROFILE_KEYWORDS: Record<string, string[]> = {
  seo: ['seo', 'search', 'visibility', 'site', 'marketing', 'content'],
  'content-strategist': ['content', 'positioning', 'brand', 'case stud', 'site', 'writing', 'copy'],
  'blog-writer': ['content', 'blog', 'writing', 'brand'],
  'youtube-script': ['content', 'video', 'youtube', 'script', 'brand'],
  marketing: ['marketing', 'lead', 'conversion', 'brand', 'contact', 'subscriber'],
  'ux-designer': [
    'ux',
    'design',
    'experience',
    'site',
    'portfolio',
    'console',
    'interface',
    'brand',
  ],
  'code-analyst': [
    'code',
    'microservice',
    'platform',
    'reliability',
    'observability',
    'security',
    'delivery automation',
    'internal operations',
    'console',
    'cluster',
    'kubernetes',
  ],
  'product-owner': [
    'internal operations',
    'delivery automation',
    'platform maturity',
    'backlog',
    'planning',
    'console',
    'projects',
  ],
  'quality-analyst': [
    'reliability',
    'platform maturity',
    'security',
    'quality',
    'console',
    'delivery automation',
  ],
  oracle: [
    'positioning',
    'brand',
    'case stud',
    'personal brand',
    'projects',
    'strategy',
    'platform maturity',
  ],
  sophia: ['knowledge', 'internal operations', 'support', 'console', 'documentation'],
  qa: ['knowledge', 'documentation', 'console', 'internal operations', 'support'],
};

export function agentEnabledForProfile(agentId: string, entries: readonly string[]): boolean {
  const normalized = entries
    .map((entry) => entry.trim().toLowerCase())
    .filter((entry) => entry && !/^(route|param|focus):/.test(entry));
  if (normalized.length === 0) return true;
  const keywords = AGENT_PROFILE_KEYWORDS[agentId] ?? [agentId.toLowerCase()];
  return normalized.some((entry) =>
    keywords.some((keyword) => entry.includes(keyword) || keyword.includes(entry))
  );
}

export function filterAgentTrendsForProfile<T extends { agent_id: string }>(
  items: readonly T[],
  scope: PageProfileScope
): T[] {
  if (scope.error) return [...items];
  const entries = [...profileFeatureSet(scope)];
  if (entries.length === 0) {
    const hasExplicitScope = scope.profiles.some(
      ({ name, in_scope }) =>
        name === scope.profile &&
        in_scope.some((entry) => entry.trim() && !/^(route|param|focus):/i.test(entry))
    );
    return hasExplicitScope ? [] : [...items];
  }
  return items.filter((item) => agentEnabledForProfile(item.agent_id, entries));
}
