import { unwrapListResponse } from './api';
import { API_BASE, apiHeaders } from './helios';

export interface ServiceRef {
  name: string;
  greekName?: string;
  mythRole?: string;
  function: string;
}

export interface Objective {
  text: string;
  metric?: string | null;
  source: string;
  responsibility?: string | null;
  profile?: string;
}

export interface Agent {
  id: string;
  name: string;
  role: string;
  responsibilities: string[];
  capabilities: string[];
  services: ServiceRef[];
  reportsTo: string | null;
  initials: string;
  avatar?: string;
  objectives?: Objective[];
  profileEnabled?: string[];
}

export interface TreeNode {
  agent: Agent;
  children: TreeNode[];
}

const hestia: ServiceRef = {
  name: 'hestia',
  greekName: 'Hestia',
  mythRole: 'Goddess of the hearth and home',
  function: 'Main admin backend API',
};

const sophia: ServiceRef = {
  name: 'sophia',
  greekName: 'Sophia',
  mythRole: 'Wisdom',
  function: 'Orchestrator / proxy in front of upstream APIs',
};

const athena: ServiceRef = {
  name: 'athena',
  greekName: 'Athena',
  mythRole: 'Goddess of wisdom',
  function: 'Wiki / knowledge base',
};

const pythia: ServiceRef = {
  name: 'pythia',
  greekName: 'Pythia',
  mythRole: 'Oracle of Delphi',
  function: 'Lead oracle / LLM scoring',
};

const argus: ServiceRef = {
  name: 'argus',
  greekName: 'Argus',
  mythRole: 'Many-eyed giant / watchman',
  function: 'Screenshot library',
};

const RAW_AGENTS: readonly Agent[] = [
  {
    id: 'sophia',
    name: 'Ask Sophia',
    role: 'Knowledge Assistant',
    responsibilities: ['Route requests to the right specialist', 'Coordinate multi-step work'],
    capabilities: ['Understand user intent', 'Combine specialist responses'],
    services: [sophia, hestia],
    reportsTo: 'oracle',
    initials: 'AS',
    profileEnabled: ['admin', 'completeautomate', 'vimalmenon'],
    avatar: '/avatars/sophia.jpg',
    objectives: [
      {
        text: 'Route requests to the right specialist',
        source: 'role_default',
        responsibility: 'Route requests to the right specialist',
      },
      {
        text: 'Coordinate multi-step work',
        source: 'role_default',
        responsibility: 'Coordinate multi-step work',
      },
    ],
  },
  {
    id: 'product-owner',
    name: 'Product Owner',
    role: 'Story-level ownership: scope, acceptance criteria, priority and sequencing',
    responsibilities: [
      'Own the backlog at story level',
      'Break work into stories with acceptance criteria',
      'Choose priority, sequencing and dependencies',
    ],
    capabilities: [
      'Prioritize competing work',
      'Define clear acceptance goals',
      'Never makes code-level decisions (files, approach, sizing, review)',
    ],
    services: [hestia],
    reportsTo: 'oracle',
    initials: 'PO',
    profileEnabled: ['admin', 'completeautomate', 'vimalmenon'],
    avatar: '/avatars/product-owner.jpg',
    objectives: [
      {
        text: 'Own the backlog at story level',
        source: 'role_default',
        responsibility: 'Own the backlog at story level',
      },
      {
        text: 'Break work into stories with acceptance criteria',
        source: 'role_default',
        responsibility: 'Break work into stories with acceptance criteria',
      },
      {
        text: 'Choose priority, sequencing and dependencies',
        source: 'role_default',
        responsibility: 'Choose priority, sequencing and dependencies',
      },
    ],
  },
  {
    id: 'quality-analyst',
    name: 'Quality Analyst',
    role: 'Independent acceptance-criteria verification and QA sign-off',
    responsibilities: [
      'Verify every completed story against its structured acceptance criteria',
      'Require clickable evidence (tests/coverage, CI runs, live tag read-back) before sign-off',
      'Send failed reviews back to In Progress with actionable findings',
    ],
    capabilities: ['Produce pass/fail verdicts', 'Gate Done until QA sign-off'],
    services: [hestia],
    reportsTo: 'product-owner',
    initials: 'QA',
    profileEnabled: ['admin', 'completeautomate', 'vimalmenon'],
    objectives: [
      {
        text: 'Verify every completed story against its structured acceptance criteria',
        source: 'role_default',
        responsibility: 'Verify every completed story against its structured acceptance criteria',
      },
      {
        text: 'Require clickable evidence (tests/coverage, CI runs, live tag read-back) before sign-off',
        source: 'role_default',
        responsibility: 'Require clickable evidence before sign-off',
      },
      {
        text: 'Send failed reviews back to In Progress with actionable findings',
        source: 'role_default',
        responsibility: 'Send failed reviews back to In Progress with actionable findings',
      },
    ],
  },
  {
    id: 'code-analyst',
    name: 'Code Analyst (Apollo)',
    role: 'Code-level decisions: which files change, implementation approach, effort/risk sizing and code review (affected_files, risk, effort)',
    responsibilities: [
      'Inspect the code and name the affected files',
      'Decide the implementation approach and sizing (effort, risk)',
      'Review story drafts for technical feasibility — no story creation, no priority',
    ],
    capabilities: ['Analyze repository structure', 'Recommend focused changes'],
    services: [hestia],
    reportsTo: 'product-owner',
    initials: 'CA',
    profileEnabled: ['admin', 'completeautomate', 'vimalmenon'],
    objectives: [
      {
        text: 'Inspect the code and name the affected files',
        source: 'role_default',
        responsibility: 'Inspect the code and name the affected files',
      },
      {
        text: 'Decide the implementation approach and sizing (effort, risk)',
        source: 'role_default',
        responsibility: 'Decide the implementation approach and sizing',
      },
      {
        text: 'Review story drafts for technical feasibility',
        source: 'role_default',
        responsibility: 'Review story drafts for technical feasibility',
      },
    ],
  },
  {
    id: 'ux-designer',
    name: 'UX Designer',
    role: 'Experience-level design ownership across mobile, tablet, desktop and other views: review screens and propose visual/UX improvements',
    responsibilities: [
      'Review screens across mobile, tablet, desktop and other views',
      'Propose visual and UX improvements grounded in the design-wiki standards and the shared component library',
      'Track whether proposed visual/UX improvements landed',
      'Visual/experience decisions only — no code-level decisions, no story creation, no priority',
    ],
    capabilities: [
      'Visual/experience decisions only — no code-level decisions, no story creation, no priority',
      'Review visual patterns across mobile, tablet, desktop and other views',
      'Translate findings into design guidance using the shared component library',
    ],
    services: [hestia, argus],
    reportsTo: 'product-owner',
    initials: 'UX',
    profileEnabled: ['admin', 'completeautomate', 'vimalmenon'],
    objectives: [
      {
        text: 'Review screens across mobile, tablet, desktop and other views',
        source: 'role_default',
        responsibility: 'Review screens across mobile, tablet, desktop and other views',
      },
      {
        text: 'Propose visual and UX improvements grounded in design-wiki standards',
        source: 'role_default',
        responsibility: 'Propose visual and UX improvements',
      },
      {
        text: 'Track whether proposed visual/UX improvements landed',
        source: 'role_default',
        responsibility: 'Track whether proposed visual/UX improvements landed',
      },
    ],
  },
  {
    id: 'blog-writer',
    name: 'Blog Writer',
    role: 'Blog content pipeline',
    responsibilities: ['Draft blog content', 'Refine content for publication'],
    capabilities: ['Turn ideas into articles', 'Adapt tone for an audience'],
    services: [hestia],
    reportsTo: 'product-owner',
    initials: 'BW',
    profileEnabled: ['vimalmenon'],
    objectives: [
      { text: 'Draft blog content', source: 'role_default', responsibility: 'Draft blog content' },
      {
        text: 'Refine content for publication',
        source: 'role_default',
        responsibility: 'Refine content for publication',
      },
    ],
  },
  {
    id: 'youtube-script',
    name: 'YouTube Script',
    role: 'Video script content pipeline',
    responsibilities: ['Plan video narratives', 'Write presenter-ready scripts'],
    capabilities: ['Structure engaging explanations', 'Prepare scripts for production'],
    services: [hestia],
    reportsTo: 'product-owner',
    initials: 'YT',
    profileEnabled: ['vimalmenon'],
    objectives: [
      {
        text: 'Plan video narratives',
        source: 'role_default',
        responsibility: 'Plan video narratives',
      },
      {
        text: 'Write presenter-ready scripts',
        source: 'role_default',
        responsibility: 'Write presenter-ready scripts',
      },
    ],
  },
  {
    id: 'marketing',
    name: 'Marketing',
    role: 'Leads, contacts, and subscriber support',
    responsibilities: ['Manage lead-oriented content', 'Support contact and subscriber workflows'],
    capabilities: ['Shape calls to action', 'Organize audience follow-up'],
    services: [hestia],
    reportsTo: 'product-owner',
    initials: 'MK',
    profileEnabled: ['completeautomate', 'vimalmenon'],
    objectives: [
      {
        text: 'Manage lead-oriented content',
        source: 'role_default',
        responsibility: 'Manage lead-oriented content',
      },
      {
        text: 'Support contact and subscriber workflows',
        source: 'role_default',
        responsibility: 'Support contact and subscriber workflows',
      },
    ],
  },
  {
    id: 'oracle',
    name: 'Oracle',
    role: 'Guideline-grounded business decision-maker',
    responsibilities: ['Apply business guidelines', 'Explain decision recommendations'],
    capabilities: ['Score options against guidance', 'Surface assumptions and tradeoffs'],
    services: [pythia],
    reportsTo: null,
    initials: 'OR',
    profileEnabled: ['admin', 'completeautomate', 'vimalmenon'],
    avatar: '/avatars/oracle.jpg',
    objectives: [
      {
        text: 'Apply business guidelines',
        source: 'role_default',
        responsibility: 'Apply business guidelines',
      },
      {
        text: 'Explain decision recommendations',
        source: 'role_default',
        responsibility: 'Explain decision recommendations',
      },
    ],
  },
  {
    id: 'qa',
    name: 'Q&A',
    role: 'Grounded question answering over the wiki',
    responsibilities: [
      'Answer questions from trusted knowledge',
      'Point out relevant source context',
    ],
    capabilities: ['Retrieve relevant guidance', 'Give concise grounded answers'],
    services: [athena],
    reportsTo: 'sophia',
    initials: 'Q&A',
    profileEnabled: ['admin', 'completeautomate', 'vimalmenon'],
    objectives: [
      {
        text: 'Answer questions from trusted knowledge',
        source: 'role_default',
        responsibility: 'Answer questions from trusted knowledge',
      },
      {
        text: 'Point out relevant source context',
        source: 'role_default',
        responsibility: 'Point out relevant source context',
      },
    ],
  },
  {
    id: 'seo',
    name: 'SEO Agent',
    role: 'Reviews home.completeautomate.com and vimalmenon.com weekly and on demand, proposing search-visibility improvements',
    responsibilities: [
      'Crawl home.completeautomate.com and vimalmenon.com',
      'Audit titles, meta descriptions, headings, internal links and Open Graph tags',
      'Propose prioritized search-visibility fixes as site suggestions',
      'Turn approved suggestions into backlog stories for the Product Owner',
    ],
    capabilities: [
      'Inspect crawled pages for SEO and intent signals',
      'Rank suggestions by impact (high, medium, low)',
      'Create a Mnemosyne story from a suggestion for the Product Owner',
    ],
    services: [hestia, pythia],
    reportsTo: 'oracle',
    initials: 'SA',
    profileEnabled: ['completeautomate', 'vimalmenon'],
    objectives: [
      {
        text: 'Crawl home.completeautomate.com and vimalmenon.com',
        source: 'role_default',
        responsibility: 'Crawl home.completeautomate.com and vimalmenon.com',
      },
      {
        text: 'Audit titles, meta descriptions, headings, internal links and Open Graph tags',
        source: 'role_default',
        responsibility:
          'Audit titles, meta descriptions, headings, internal links and Open Graph tags',
      },
      {
        text: 'Propose prioritized search-visibility fixes as site suggestions',
        source: 'role_default',
        responsibility: 'Propose prioritized search-visibility fixes',
      },
      {
        text: 'Turn approved suggestions into backlog stories for the Product Owner',
        source: 'role_default',
        responsibility: 'Turn approved suggestions into backlog stories',
      },
    ],
  },
  {
    id: 'content-strategist',
    name: 'Content Strategist',
    role: 'Reviews site content weekly and on demand for message clarity, audience fit, page structure, CTA strength, and missing or duplicated topics',
    responsibilities: [
      'Review home.completeautomate.com and vimalmenon.com content weekly and on demand',
      'Assess message clarity, audience fit, page structure and CTA strength',
      'Identify missing or duplicated topics and propose content improvements',
    ],
    capabilities: [
      'Turn crawl evidence into structured content suggestions',
      'Prioritize recommendations by impact (high, medium, low)',
      'Create a Mnemosyne story from a suggestion for the Product Owner',
    ],
    services: [hestia, pythia],
    reportsTo: 'oracle',
    initials: 'CS',
    profileEnabled: ['completeautomate', 'vimalmenon'],
    objectives: [
      {
        text: 'Review home.completeautomate.com and vimalmenon.com content weekly and on demand',
        source: 'role_default',
        responsibility: 'Review site content weekly and on demand',
      },
      {
        text: 'Assess message clarity, audience fit, page structure and CTA strength',
        source: 'role_default',
        responsibility: 'Assess message clarity, audience fit, page structure and CTA strength',
      },
      {
        text: 'Identify missing or duplicated topics and propose content improvements',
        source: 'role_default',
        responsibility: 'Identify missing or duplicated topics',
      },
    ],
  },
];

/** Every agent is self-improving: it records the outcomes of its own work and reuses them as feedback. */
export const SELF_IMPROVEMENT_CAPABILITY =
  'Self-improving: records the outcomes of its own work and reuses them as feedback in future runs';

export const AGENTS: readonly Agent[] = RAW_AGENTS.map((agent) => ({
  ...agent,
  capabilities: [...agent.capabilities, SELF_IMPROVEMENT_CAPABILITY],
}));

export function buildTree(agents: readonly Agent[]): TreeNode[] {
  if (agents.length === 0) return [];

  const byId = new Map(agents.map((agent) => [agent.id, agent]));
  const childrenByParent = new Map<string, Agent[]>();

  for (const agent of agents) {
    if (agent.reportsTo && byId.has(agent.reportsTo)) {
      const children = childrenByParent.get(agent.reportsTo) ?? [];
      children.push(agent);
      childrenByParent.set(agent.reportsTo, children);
    }
  }

  const states = new Map<string, number>();
  const cycleMembers = new Set<string>();

  const visit = (agent: Agent, path: string[]): void => {
    const state = states.get(agent.id) ?? 0;
    if (state === 2) return;

    if (state === 1) {
      const cycleStart = path.indexOf(agent.id);
      path.slice(cycleStart).forEach((id) => cycleMembers.add(id));
      return;
    }

    states.set(agent.id, 1);

    if (agent.reportsTo) {
      const parent = byId.get(agent.reportsTo);
      if (parent) visit(parent, [...path, agent.id]);
    }

    states.set(agent.id, 2);
  };

  agents.forEach((agent) => visit(agent, []));

  const rootAgents = agents.filter(
    (agent) => !agent.reportsTo || !byId.has(agent.reportsTo) || cycleMembers.has(agent.id)
  );
  const built = new Set<string>();

  const toNode = (agent: Agent): TreeNode => {
    built.add(agent.id);

    const children = (childrenByParent.get(agent.id) ?? [])
      .filter((child) => !cycleMembers.has(child.id) && !built.has(child.id))
      .map(toNode);

    return { agent, children };
  };

  return rootAgents.filter((agent) => !built.has(agent.id)).map(toNode);
}

/** Agent record returned by Hestia's `GET /agents` ListResponse. */
export interface AgentRecord {
  id: string;
  name: string;
  role: string;
  reports_to: string | null;
  created_at?: string | null;
  updated_at?: string | null;
  objectives?: Objective[];
}

/** `{ items: [...] }` envelope returned by `GET /agents`. */
export interface AgentListResponse {
  items: AgentRecord[];
}

/** Agent registry entry shape returned inside `AgentRegistryListResponse.items`. */
export interface AgentRegistryEntry extends AgentRecord {
  agent_id?: string;
  responsibilities?: string[];
  parent_id?: string | null;
  profile_enabled?: string[];
  lessons_enabled?: boolean;
}

/** Alias matching the Hestia `/agents` response model name. */
export type AgentRegistryListResponse = AgentListResponse;

/** Fetch `/agents` and unwrap the `.items` ListResponse into a plain array. */
export async function listAgents(
  fetchImpl: typeof fetch = fetch,
  profile?: string
): Promise<AgentRecord[]> {
  const url = profile
    ? `${API_BASE}/agents?profile=${encodeURIComponent(profile)}`
    : `${API_BASE}/agents`;
  const resp = await fetchImpl(url, {
    headers: await apiHeaders(),
  });
  if (!resp.ok) {
    throw new Error(`Failed to load agents: ${resp.status}`);
  }
  return unwrapListResponse<AgentRecord>(await resp.json());
}

/** Alias for {@link listAgents}. */
export const fetchAgents = listAgents;

/** Fetch `/agent-registry/records` with optional profile filter. */
export async function listAgentRegistryRecords(
  profile?: string,
  fetchImpl: typeof fetch = fetch
): Promise<AgentRegistryEntry[]> {
  const params = profile ? `?profile=${encodeURIComponent(profile)}` : '';
  const resp = await fetchImpl(`${API_BASE}/agent-registry/records${params}`, {
    headers: await apiHeaders(),
  });
  if (!resp.ok) {
    throw new Error(`Failed to load agent registry: ${resp.status}`);
  }
  return unwrapListResponse<AgentRegistryEntry>(await resp.json());
}

/** Alias making the agent-registry fetch name explicit. */
export const fetchAgentRegistry = listAgents;
