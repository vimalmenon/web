import { afterEach, describe, expect, it, vi } from 'vitest';
import { AGENT_ROUTES } from '../nav/hubs';

vi.mock('./helios', () => ({
  API_BASE: 'https://focus.test',
  apiHeaders: vi.fn().mockResolvedValue({ 'Content-Type': 'application/json' }),
}));

import {
  AGENTS,
  SELF_IMPROVEMENT_CAPABILITY,
  buildTree,
  fetchAgentRegistry,
  fetchAgents,
  listAgentRegistryRecords,
  listAgents,
  type Agent,
  type AgentRecord,
  type AgentRegistryEntry,
  type AgentRegistryListResponse,
} from './agents';

describe('buildTree', () => {
  it('builds the hierarchy with Oracle as the single root', () => {
    const roots = buildTree(AGENTS);
    const [oracle] = roots;

    expect(roots.map(({ agent }) => agent.id)).toEqual(['oracle']);
    expect(oracle.children.map(({ agent }) => agent.id)).toEqual([
      'sophia',
      'product-owner',
      'seo',
      'content-strategist',
    ]);
    const sophia = oracle.children.find(({ agent }) => agent.id === 'sophia');
    expect(sophia?.children.map(({ agent }) => agent.id)).toEqual(['qa']);
  });

  it('keeps the Oracle > Product Owner > Code Analyst hierarchy', () => {
    const oracle = buildTree(AGENTS).find(({ agent }) => agent.id === 'oracle');
    const productOwner = oracle?.children.find(({ agent }) => agent.id === 'product-owner');

    expect(AGENTS.find(({ id }) => id === 'oracle')?.reportsTo).toBeNull();
    expect(AGENTS.find(({ id }) => id === 'product-owner')?.reportsTo).toBe('oracle');
    // Oracle is business/feature level — the Code Analyst works for the Product Owner, never for Oracle.
    expect(AGENTS.find(({ id }) => id === 'code-analyst')?.reportsTo).toBe('product-owner');
    expect(productOwner?.children.map(({ agent }) => agent.id)).toContain('code-analyst');
  });

  it('includes the Quality Analyst among Product Owner reports', () => {
    const oracle = buildTree(AGENTS).find(({ agent }) => agent.id === 'oracle');
    const productOwner = oracle?.children.find(({ agent }) => agent.id === 'product-owner');

    expect(productOwner?.children.map(({ agent }) => agent.id)).toEqual([
      'quality-analyst',
      'code-analyst',
      'ux-designer',
      'blog-writer',
      'youtube-script',
      'marketing',
    ]);
  });

  it('treats missing parents as roots', () => {
    const agents: Agent[] = [
      { ...AGENTS[0], id: 'root', reportsTo: null },
      { ...AGENTS[1], id: 'orphan', reportsTo: 'missing' },
    ];

    expect(buildTree(agents).map(({ agent }) => agent.id)).toEqual(['root', 'orphan']);
  });

  it('detaches cycles without hanging', () => {
    const agents: Agent[] = [
      { ...AGENTS[0], id: 'a', reportsTo: 'b' },
      { ...AGENTS[1], id: 'b', reportsTo: 'a' },
    ];

    expect(buildTree(agents).map(({ agent }) => agent.id)).toEqual(['a', 'b']);
  });

  it('returns an empty forest for empty input', () => {
    expect(buildTree([])).toEqual([]);
  });
});

describe('AGENTS', () => {
  it('lists Apollo only as the Code Analyst', () => {
    expect(AGENTS).toHaveLength(12);
    expect(AGENTS.some(({ id }) => id === 'apollo')).toBe(false);
    expect(AGENTS.filter(({ id }) => id === 'code-analyst')).toMatchObject([
      {
        id: 'code-analyst',
        name: 'Code Analyst (Apollo)',
        role: expect.stringMatching(/Code-level decisions.*affected_files.*risk.*effort/),
      },
    ]);
  });

  it('keeps the Product Owner at story level and the Code Analyst at code level', () => {
    const productOwner = AGENTS.find(({ id }) => id === 'product-owner');
    const codeAnalyst = AGENTS.find(({ id }) => id === 'code-analyst');

    expect(productOwner?.role).toMatch(/story-level/i);
    expect(productOwner?.responsibilities.join(' ')).toMatch(/story level/i);
    expect(productOwner?.capabilities.join(' ')).toMatch(/never makes code-level decisions/i);
    expect(productOwner?.role).not.toMatch(/affected files|implementation approach|effort/i);
    expect(codeAnalyst?.role).toMatch(/code-level decisions/i);
    expect(codeAnalyst?.role).toMatch(/affected files|implementation approach/i);
    expect(codeAnalyst?.responsibilities.join(' ')).toMatch(/no story creation, no priority/i);
  });

  it('gives the UX Designer an experience-level contract reporting to product-owner', () => {
    const ux = AGENTS.find(({ id }) => id === 'ux-designer');
    expect(ux).toMatchObject({
      id: 'ux-designer',
      name: 'UX Designer',
      reportsTo: 'product-owner',
      initials: 'UX',
    });
    expect(ux?.role).toMatch(/experience-level/i);
    expect(ux?.role).toMatch(/mobile/i);
    expect(ux?.role).toMatch(/tablet/i);
    expect(ux?.role).toMatch(/desktop/i);
    const responsibilities = ux?.responsibilities.join(' ') ?? '';
    expect(responsibilities).toMatch(/review screens/i);
    expect(responsibilities).toMatch(/propose visual.*UX improvements/i);
    expect(responsibilities).toMatch(/track whether.*landed/i);
    const contract = [ux?.role, ...(ux?.responsibilities ?? []), ...(ux?.capabilities ?? [])].join(
      ' '
    );
    expect(contract).toMatch(/visual\/experience decisions only/i);
    expect(contract).toMatch(/no code-level decisions/i);
    expect(contract).toMatch(/no story creation/i);
    expect(contract).toMatch(/no priority/i);
  });

  it('makes every agent self-improving', () => {
    expect(AGENTS.length).toBeGreaterThan(0);
    for (const agent of AGENTS) {
      expect(agent.capabilities).toContain(SELF_IMPROVEMENT_CAPABILITY);
      expect(agent.capabilities.some((c) => c.startsWith('Self-improving:'))).toBe(true);
    }
  });

  it('lists Sophia as Knowledge Assistant and keeps Q&A separate from Quality Analyst', () => {
    expect(AGENTS.find(({ id }) => id === 'sophia')).toMatchObject({
      role: 'Knowledge Assistant',
      reportsTo: 'oracle',
      avatar: '/avatars/sophia.jpg',
      initials: 'AS',
    });
    expect(AGENTS.find(({ id }) => id === 'quality-analyst')).toMatchObject({
      reportsTo: 'product-owner',
    });
    expect(AGENTS.find(({ id }) => id === 'qa')).toMatchObject({
      name: 'Q&A',
      reportsTo: 'sophia',
    });
  });

  it('lists the Quality Analyst as a Product Owner report using Hestia', () => {
    expect(AGENTS.find(({ id }) => id === 'quality-analyst')).toMatchObject({
      name: 'Quality Analyst',
      reportsTo: 'product-owner',
      services: [{ name: 'hestia' }],
    });
  });

  it('includes the SEO Agent and Content Strategist reporting to Oracle', () => {
    for (const { id, name, initials, role } of [
      {
        id: 'seo',
        name: 'SEO Agent',
        initials: 'SA',
        role: /reviews.*home\.completeautomate\.com.*vimalmenon\.com.*weekly.*on demand.*search-visibility/i,
      },
      {
        id: 'content-strategist',
        name: 'Content Strategist',
        initials: 'CS',
        role: /content.*weekly.*on demand.*message clarity.*audience fit.*page structure.*CTA.*missing.*duplicated topics/i,
      },
    ]) {
      const agent = AGENTS.find((candidate) => candidate.id === id);
      expect(agent).toMatchObject({
        id,
        name,
        initials,
        role: expect.stringMatching(role),
        reportsTo: 'oracle',
        services: [{ name: 'hestia' }, { name: 'pythia' }],
      });
      expect(agent?.responsibilities.length).toBeGreaterThan(0);
      expect(agent?.capabilities.length).toBeGreaterThan(0);
      expect(agent?.avatar).toBeUndefined();
    }
  });

  it('exposes both new agents through AGENT_ROUTES', () => {
    expect(AGENT_ROUTES.seo).toBe('/team/seo-agent');
    expect(AGENT_ROUTES['content-strategist']).toBe('/content-strategy');
  });

  it('contains complete agent metadata', () => {
    for (const agent of AGENTS) {
      expect(agent.id).not.toBe('');
      expect(agent.name).not.toBe('');
      expect(agent.initials).not.toBe('');
      expect(agent.role).not.toBe('');
      expect(agent.responsibilities.length).toBeGreaterThan(0);
      expect(agent.capabilities.length).toBeGreaterThan(0);
      expect(agent.services.length).toBeGreaterThan(0);
    }
  });

  it('assigns distinct initials to every agent', () => {
    const initials = new Set(AGENTS.map((agent) => agent.initials));
    expect(initials.size).toBe(AGENTS.length);
  });

  it('contains valid service references', () => {
    for (const agent of AGENTS) {
      for (const service of agent.services) {
        expect(service.name).not.toBe('');
        expect(service.function).not.toBe('');
      }
    }
  });
});

describe('listAgents', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('fetches /agents and unwraps the items ListResponse', async () => {
    const records: AgentRecord[] = [
      {
        id: 'sophia',
        name: 'Ask Sophia',
        role: 'Knowledge Assistant',
        reports_to: 'oracle',
      },
      {
        id: 'oracle',
        name: 'Oracle',
        role: 'Guideline-grounded business decision-maker',
        reports_to: null,
      },
    ];
    const fetchMock = vi
      .fn()
      .mockResolvedValue(
        new Response(JSON.stringify({ items: records, total: 2 }), { status: 200 })
      );
    vi.stubGlobal('fetch', fetchMock);

    const result = await listAgents();

    expect(result).toEqual(records);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toBe('https://focus.test/agents');
    expect(result[0].role).toBe('Knowledge Assistant');
    expect(result[0].reports_to).toBe('oracle');
    expect(fetchAgents).toBe(listAgents);
  });

  it('unwraps an empty items array to [] and matches AgentRegistryListResponse', async () => {
    const payload: AgentRegistryListResponse = { items: [] };
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response(JSON.stringify(payload), { status: 200 }))
    );

    const result = await listAgents();

    expect(result).toEqual([]);
    expect(fetchAgentRegistry).toBe(listAgents);
  });

  it('propagates non-ok responses', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{}', { status: 503 })));

    await expect(listAgents()).rejects.toThrow('Failed to load agents: 503');
  });
});

describe('agent objectives', () => {
  it('defines role-specific objectives for every agent', () => {
    for (const agent of AGENTS) {
      expect(agent.objectives, `${agent.id} missing objectives`).toBeDefined();
      expect(agent.objectives!.length).toBeGreaterThan(0);
      for (const objective of agent.objectives!) {
        expect(objective.text).not.toBe('');
        expect(objective.source).toBe('role_default');
      }
    }
  });

  it('keeps objectives role-specific (SEO, code analyst, UX designer)', () => {
    const seo = AGENTS.find((agent) => agent.id === 'seo');
    const codeAnalyst = AGENTS.find((agent) => agent.id === 'code-analyst');
    const uxDesigner = AGENTS.find((agent) => agent.id === 'ux-designer');

    expect(seo?.objectives?.some((o) => /search-visibility/i.test(o.text))).toBe(true);
    expect(codeAnalyst?.objectives?.some((o) => /affected files/i.test(o.text))).toBe(true);
    expect(uxDesigner?.objectives?.some((o) => /visual and UX/i.test(o.text))).toBe(true);
  });

  it('passes the requested profile to listAgents', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify({ items: [] }), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    await listAgents(fetch, 'completeautomate');

    expect(fetchMock.mock.calls[0][0]).toBe('https://focus.test/agents?profile=completeautomate');
  });
});

describe('listAgentRegistryRecords', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('fetches /agent-registry/records with the profile filter', async () => {
    const records: AgentRegistryEntry[] = [
      {
        id: 'seo',
        agent_id: 'seo',
        name: 'SEO Agent',
        role: 'Search visibility',
        reports_to: 'product-owner',
        parent_id: 'product-owner',
        profile_enabled: ['completeautomate', 'vimalmenon'],
        lessons_enabled: true,
      },
    ];
    const fetchMock = vi
      .fn()
      .mockResolvedValue(
        new Response(JSON.stringify({ items: records, total: 1 }), { status: 200 })
      );
    vi.stubGlobal('fetch', fetchMock);

    const result = await listAgentRegistryRecords('completeautomate');

    expect(result).toEqual(records);
    expect(fetchMock.mock.calls[0][0]).toBe(
      'https://focus.test/agent-registry/records?profile=completeautomate'
    );
    expect(result[0].profile_enabled).toEqual(['completeautomate', 'vimalmenon']);
    expect(result[0].lessons_enabled).toBe(true);
  });

  it('omits the profile query when no profile is given', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify({ items: [] }), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(listAgentRegistryRecords()).resolves.toEqual([]);
    expect(fetchMock.mock.calls[0][0]).toBe('https://focus.test/agent-registry/records');
  });

  it('propagates non-ok responses', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{}', { status: 500 })));

    await expect(listAgentRegistryRecords('admin')).rejects.toThrow(
      'Failed to load agent registry: 500'
    );
  });
});

describe('agent static profile enablement', () => {
  it('disables SEO and content agents for the admin profile', () => {
    const byId = new Map(AGENTS.map((agent) => [agent.id, agent]));
    expect(byId.get('seo')?.profileEnabled).toEqual(['completeautomate', 'vimalmenon']);
    expect(byId.get('content-strategist')?.profileEnabled).toEqual([
      'completeautomate',
      'vimalmenon',
    ]);
    expect(byId.get('marketing')?.profileEnabled).toEqual(['completeautomate', 'vimalmenon']);
    expect(byId.get('blog-writer')?.profileEnabled).toEqual(['vimalmenon']);
    expect(byId.get('youtube-script')?.profileEnabled).toEqual(['vimalmenon']);
    expect(byId.get('product-owner')?.profileEnabled).toEqual([
      'admin',
      'completeautomate',
      'vimalmenon',
    ]);
  });
});
