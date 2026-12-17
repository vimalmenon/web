export interface ServiceRef {
  name: string;
  greekName?: string;
  mythRole?: string;
  function: string;
}

export interface Agent {
  id: string;
  name: string;
  role: string;
  responsibilities: string[];
  capabilities: string[];
  services: ServiceRef[];
  reportsTo: string | null;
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

export const AGENTS: readonly Agent[] = [
  {
    id: 'sophia',
    name: 'Ask Sophia',
    role: 'Top-level assistant and team orchestrator',
    responsibilities: ['Route requests to the right specialist', 'Coordinate multi-step work'],
    capabilities: ['Understand user intent', 'Combine specialist responses'],
    services: [sophia, hestia],
    reportsTo: null,
  },
  {
    id: 'product-owner',
    name: 'Product Owner',
    role: 'Backlog ownership and delivery prioritization',
    responsibilities: ['Own the backlog', 'Break work into stories', 'Choose priorities'],
    capabilities: ['Prioritize competing work', 'Define clear acceptance goals'],
    services: [hestia],
    reportsTo: 'sophia',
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
    reportsTo: 'sophia',
  },
  {
    id: 'code-analyst',
    name: 'Code Analyst',
    role: 'Static code analysis and change advisory',
    responsibilities: ['Inspect code changes', 'Identify implementation risks'],
    capabilities: ['Analyze repository structure', 'Recommend focused changes'],
    services: [hestia],
    reportsTo: 'product-owner',
  },
  {
    id: 'ux-designer',
    name: 'UX Designer',
    role: 'Screenshot library and design suggestions',
    responsibilities: ['Organize interface references', 'Suggest usability improvements'],
    capabilities: ['Review visual patterns', 'Translate findings into design guidance'],
    services: [argus],
    reportsTo: 'product-owner',
  },
  {
    id: 'blog-writer',
    name: 'Blog Writer',
    role: 'Blog content pipeline',
    responsibilities: ['Draft blog content', 'Refine content for publication'],
    capabilities: ['Turn ideas into articles', 'Adapt tone for an audience'],
    services: [hestia],
    reportsTo: 'product-owner',
  },
  {
    id: 'youtube-script',
    name: 'YouTube Script',
    role: 'Video script content pipeline',
    responsibilities: ['Plan video narratives', 'Write presenter-ready scripts'],
    capabilities: ['Structure engaging explanations', 'Prepare scripts for production'],
    services: [hestia],
    reportsTo: 'product-owner',
  },
  {
    id: 'marketing',
    name: 'Marketing',
    role: 'Leads, contacts, and subscriber support',
    responsibilities: ['Manage lead-oriented content', 'Support contact and subscriber workflows'],
    capabilities: ['Shape calls to action', 'Organize audience follow-up'],
    services: [hestia],
    reportsTo: 'product-owner',
  },
  {
    id: 'oracle',
    name: 'Oracle',
    role: 'Guideline-grounded business decision-maker',
    responsibilities: ['Apply business guidelines', 'Explain decision recommendations'],
    capabilities: ['Score options against guidance', 'Surface assumptions and tradeoffs'],
    services: [pythia],
    reportsTo: 'sophia',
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
  },
  {
    id: 'wiki',
    name: 'Wiki',
    role: 'Knowledge base maintenance',
    responsibilities: ['Organize team knowledge', 'Maintain useful reference articles'],
    capabilities: ['Summarize durable knowledge', 'Improve discoverability of information'],
    services: [athena],
    reportsTo: 'sophia',
  },
];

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
