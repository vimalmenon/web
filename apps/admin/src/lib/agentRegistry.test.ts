import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('./helios', () => ({
  API_BASE: 'https://focus.test',
  apiHeaders: vi.fn().mockResolvedValue({ 'Content-Type': 'application/json' }),
}));

import {
  AGENT_PROFILES,
  agentDescendantIds,
  buildAgentHierarchy,
  createsHierarchyCycle,
  deleteAgentRegistryRecord,
  listAgentRegistryRecords,
  parseResponsibilities,
  saveAgentRegistryRecord,
  validateAgentDraft,
  type AgentRegistryRecord,
} from './agentRegistry';

function record(overrides: Partial<AgentRegistryRecord> = {}): AgentRegistryRecord {
  return {
    agent_id: 'oracle',
    name: 'Oracle',
    role: 'Decision maker',
    responsibilities: ['Apply guidelines'],
    parent_id: null,
    profile_enabled: [...AGENT_PROFILES],
    objectives: [],
    lessons_enabled: true,
    ...overrides,
  };
}

const records: AgentRegistryRecord[] = [
  record(),
  record({ agent_id: 'product-owner', name: 'Product Owner', parent_id: 'oracle' }),
  record({ agent_id: 'seo', name: 'SEO Agent', parent_id: 'product-owner' }),
];

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('agentRegistry client', () => {
  it('lists records from the /api/v1 agent-registry route', async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify({ items: records }), { status: 200 }));

    const result = await listAgentRegistryRecords(fetchImpl as unknown as typeof fetch);

    expect(result).toEqual(records);
    expect(fetchImpl.mock.calls[0][0]).toBe('https://focus.test/api/v1/agent-registry/records');
    expect(fetchImpl.mock.calls[0][1]).toMatchObject({
      headers: { 'Content-Type': 'application/json' },
    });
  });

  it('unwraps empty lists and surfaces backend error details or status fallback', async () => {
    const emptyFetch = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify({ items: [] }), { status: 200 }));
    await expect(listAgentRegistryRecords(emptyFetch as unknown as typeof fetch)).resolves.toEqual(
      []
    );

    const detailFetch = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify({ detail: 'clio down' }), { status: 502 }));
    await expect(listAgentRegistryRecords(detailFetch as unknown as typeof fetch)).rejects.toThrow(
      'clio down'
    );

    const textFetch = vi.fn().mockResolvedValue(new Response('oops', { status: 503 }));
    await expect(listAgentRegistryRecords(textFetch as unknown as typeof fetch)).rejects.toThrow(
      'Failed to load agent registry: 503'
    );
  });

  it('PUTs a record to the encoded agent id URL', async () => {
    const saved = record({ agent_id: 'qa-agent', name: 'QA Agent' });
    const fetchImpl = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify(saved), { status: 200 }));

    const result = await saveAgentRegistryRecord(saved, fetchImpl as unknown as typeof fetch);

    expect(result).toEqual(saved);
    expect(fetchImpl.mock.calls[0][0]).toBe(
      'https://focus.test/api/v1/agent-registry/records/qa-agent'
    );
    expect(fetchImpl.mock.calls[0][1].method).toBe('PUT');
    expect(JSON.parse(fetchImpl.mock.calls[0][1].body as string)).toEqual(saved);

    const failure = vi
      .fn()
      .mockResolvedValue(
        new Response(JSON.stringify({ detail: 'unknown parent ghost' }), { status: 400 })
      );
    await expect(
      saveAgentRegistryRecord(saved, failure as unknown as typeof fetch)
    ).rejects.toThrow('unknown parent ghost');
  });

  it('DELETEs a record by agent id', async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify({ deleted: true }), { status: 200 }));

    await deleteAgentRegistryRecord('product-owner', fetchImpl as unknown as typeof fetch);

    expect(fetchImpl.mock.calls[0][0]).toBe(
      'https://focus.test/api/v1/agent-registry/records/product-owner'
    );
    expect(fetchImpl.mock.calls[0][1].method).toBe('DELETE');

    const failure = vi.fn().mockResolvedValue(new Response('no', { status: 500 }));
    await expect(
      deleteAgentRegistryRecord('ghost', failure as unknown as typeof fetch)
    ).rejects.toThrow('Failed to delete agent: 500');
  });
});

describe('hierarchy helpers', () => {
  it('parses responsibilities one per line and trims blanks', () => {
    expect(parseResponsibilities(' First \n\n Second\r\n  \nThird')).toEqual([
      'First',
      'Second',
      'Third',
    ]);
    expect(parseResponsibilities('   ')).toEqual([]);
  });

  it('finds descendants and detects cycles', () => {
    expect([...agentDescendantIds(records, 'oracle')].sort()).toEqual(['product-owner', 'seo']);
    expect([...agentDescendantIds(records, 'seo')]).toEqual([]);

    expect(createsHierarchyCycle(records, 'oracle', 'seo')).toBe(true);
    expect(createsHierarchyCycle(records, 'oracle', 'oracle')).toBe(true);
    expect(createsHierarchyCycle(records, 'seo', 'oracle')).toBe(false);
    expect(createsHierarchyCycle(records, 'new-agent', 'seo')).toBe(false);
  });

  it('builds a visual hierarchy tree with roots and nested children', () => {
    const tree = buildAgentHierarchy(records);

    expect(tree).toHaveLength(1);
    expect(tree[0].record.agent_id).toBe('oracle');
    expect(tree[0].children.map((node) => node.record.agent_id)).toEqual(['product-owner']);
    expect(tree[0].children[0].children.map((node) => node.record.agent_id)).toEqual(['seo']);
    expect(buildAgentHierarchy([])).toEqual([]);
  });

  it('keeps unknown-parent agents as roots and does not hang on cycles', () => {
    const orphan = record({ agent_id: 'orphan', parent_id: 'missing' });
    expect(buildAgentHierarchy([orphan]).map((node) => node.record.agent_id)).toEqual(['orphan']);

    const a = record({ agent_id: 'a', parent_id: 'b' });
    const b = record({ agent_id: 'b', parent_id: 'a' });
    const cyclicTree = buildAgentHierarchy([a, b]);
    expect(cyclicTree.map((node) => node.record.agent_id)).toEqual(['a']);
    expect(cyclicTree[0].children.map((node) => node.record.agent_id)).toEqual(['b']);
  });

  it('validates required fields, ids, duplicates, profiles and parents', () => {
    expect(
      validateAgentDraft(
        records,
        {
          agent_id: '',
          name: '',
          role: '',
          responsibilities: '',
          parent_id: null,
          profile_enabled: [],
        },
        { isNew: true }
      )
    ).toEqual([
      'Agent ID is required.',
      'Name is required.',
      'Role is required.',
      'Select at least one profile.',
    ]);

    expect(
      validateAgentDraft(
        records,
        {
          agent_id: 'INVALID ID',
          name: 'New',
          role: 'Role',
          responsibilities: '',
          parent_id: null,
          profile_enabled: ['admin'],
        },
        { isNew: true }
      )
    ).toEqual(['Agent ID must use lowercase letters, numbers, hyphens or underscores.']);

    expect(
      validateAgentDraft(
        records,
        {
          agent_id: 'oracle',
          name: 'Oracle',
          role: 'Role',
          responsibilities: '',
          parent_id: null,
          profile_enabled: ['admin'],
        },
        { isNew: true }
      )
    ).toEqual(['Agent ID "oracle" already exists.']);

    expect(
      validateAgentDraft(
        records,
        {
          agent_id: 'oracle',
          name: 'Oracle',
          role: 'Role',
          responsibilities: '',
          parent_id: 'oracle',
          profile_enabled: ['admin'],
        },
        { isNew: false }
      )
    ).toEqual(['Circular hierarchy: an agent cannot report to itself.']);

    expect(
      validateAgentDraft(
        records,
        {
          agent_id: 'oracle',
          name: 'Oracle',
          role: 'Role',
          responsibilities: '',
          parent_id: 'seo',
          profile_enabled: ['admin'],
        },
        { isNew: false }
      )
    ).toEqual(['Circular hierarchy detected: an agent cannot report to one of its descendants.']);

    expect(
      validateAgentDraft(
        records,
        {
          agent_id: 'new-agent',
          name: 'New',
          role: 'Role',
          responsibilities: '',
          parent_id: 'ghost',
          profile_enabled: ['admin'],
        },
        { isNew: true }
      )
    ).toEqual(['Parent agent "ghost" was not found.']);

    expect(
      validateAgentDraft(
        records,
        {
          agent_id: 'new-agent',
          name: 'New Agent',
          role: 'Role',
          responsibilities: '',
          parent_id: 'seo',
          profile_enabled: ['admin'],
        },
        { isNew: true }
      )
    ).toEqual([]);
  });
});
