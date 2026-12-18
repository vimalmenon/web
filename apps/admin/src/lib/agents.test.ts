import { describe, expect, it } from 'vitest';
import { AGENTS, buildTree, type Agent } from './agents';

describe('buildTree', () => {
  it('builds the hierarchy with Oracle as the only root', () => {
    const roots = buildTree(AGENTS);
    const [oracle] = roots;

    expect(roots.map(({ agent }) => agent.id)).toEqual(['oracle']);
    expect(oracle.children.map(({ agent }) => agent.id)).toEqual([
      'sophia',
      'product-owner',
      'code-analyst',
    ]);
    const [sophia] = oracle.children;
    expect(sophia.children.map(({ agent }) => agent.id)).toEqual(['qa']);
  });

  it('includes the Quality Analyst among Product Owner reports', () => {
    const oracle = buildTree(AGENTS).find(({ agent }) => agent.id === 'oracle');
    const productOwner = oracle?.children.find(({ agent }) => agent.id === 'product-owner');

    expect(productOwner?.children.map(({ agent }) => agent.id)).toEqual([
      'quality-analyst',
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
  it('lists Sophia under Oracle and Q&A separately under Sophia', () => {
    const sophia = AGENTS.find(({ id }) => id === 'sophia');
    const qa = AGENTS.find(({ id }) => id === 'qa');

    expect(sophia).toMatchObject({ role: 'Knowledge Assistant', reportsTo: 'oracle' });
    expect(qa).toBeDefined();
    expect(qa).toMatchObject({
      role: 'Grounded question answering over the wiki',
      reportsTo: 'sophia',
    });
    expect(qa).not.toBe(sophia);
    expect(AGENTS).toHaveLength(10);
  });

  it('lists Apollo only as the Code Analyst', () => {
    expect(AGENTS).toHaveLength(10);
    expect(AGENTS.some(({ id }) => id === 'apollo')).toBe(false);
    expect(AGENTS.filter(({ id }) => id === 'code-analyst')).toMatchObject([
      {
        id: 'code-analyst',
        name: 'Code Analyst (Apollo)',
        role: expect.stringMatching(
          /Apollo is the code analysis agent.*sizing.*review.*affected_files.*risk.*effort/
        ),
      },
    ]);
  });

  it('lists the Quality Analyst as a Product Owner report using Hestia', () => {
    expect(AGENTS.find(({ id }) => id === 'quality-analyst')).toMatchObject({
      name: 'Quality Analyst',
      reportsTo: 'product-owner',
      services: [{ name: 'hestia' }],
    });
  });

  it('contains complete agent metadata', () => {
    for (const agent of AGENTS) {
      expect(agent.id).not.toBe('');
      expect(agent.name).not.toBe('');
      expect(agent.initials).not.toBe('');
      expect(agent.role).not.toBe('');
      expect(agent.responsibilities.length).toBeGreaterThan(0);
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
