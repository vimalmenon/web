import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { agentObjectives, agentSkillSummaries } from '../mocks/fixtures';
import {
  getAgentObjectives,
  getAgentSkillSummary,
  useAgentSkills,
  useAgentSkillsForProfile,
} from './agentSkills';
import { API_BASE } from './helios';

vi.mock('./helios', async (importOriginal) => ({
  ...(await importOriginal()),
  apiHeaders: vi.fn().mockResolvedValue({ Authorization: 'Bearer test-token' }),
}));

const summary = agentSkillSummaries.oracle;
const objectives = agentObjectives.oracle;
const respond = (url: string) =>
  Response.json(url.includes('/agent-skills/') ? summary : objectives);
const fetchMock = vi.fn<(url: string, init?: RequestInit) => Promise<Response>>();

beforeEach(() => {
  fetchMock.mockReset().mockImplementation(async (url) => respond(url));
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('agent skills fetchers', () => {
  it('encodes the agent and profile, passes auth headers, and omits blank profiles', async () => {
    expect(await getAgentSkillSummary('agent/one', 'a + b')).toEqual(summary);
    expect(await getAgentObjectives('agent/one', '')).toEqual(objectives);
    const init = { headers: { Authorization: 'Bearer test-token' } };
    expect(fetchMock.mock.calls).toEqual([
      [`${API_BASE}/api/v1/agent-skills/agent%2Fone/summary?profile=a%20%2B%20b`, init],
      [`${API_BASE}/api/v1/agent-objectives/agent%2Fone`, init],
    ]);
  });

  it('throws an endpoint-specific error with the response status', async () => {
    fetchMock.mockImplementation(async () => new Response(null, { status: 503 }));
    await expect(getAgentSkillSummary('oracle')).rejects.toThrow(
      'Unable to load agent skill summary (503)'
    );
    await expect(getAgentObjectives('oracle', 'completeautomate')).rejects.toThrow(
      'Unable to load agent objectives (503)'
    );
  });
});

describe('agent skills hooks', () => {
  it('fetches skills and objectives for the specified profile', async () => {
    const { result } = renderHook(() =>
      useAgentSkillsForProfile('oracle', 'completeautomate')
    );
    expect(result.current.loading).toBe(true);
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current).toMatchObject({
      summary,
      objectives,
      profile: 'completeautomate',
      error: null,
    });
    expect(result.current.skillSummary).toBe(result.current.summary);
    expect(result.current.agentObjectives).toBe(result.current.objectives);
  });

  it('clears errors on retry and resets data when disabled or without an agent', async () => {
    fetchMock.mockRejectedValueOnce('offline');
    const initialProps: { id: string | null; enabled: boolean } = { id: 'oracle', enabled: true };
    const { result, rerender } = renderHook(
      ({ id, enabled }) => useAgentSkillsForProfile(id, ''),
      { initialProps }
    );
    await waitFor(() => expect(result.current.error).toBe('Unable to load agent skills.'));
    expect(result.current.loading).toBe(false);
    expect(result.current.refetch).toBe(result.current.reload);
    expect(result.current.retry).toBe(result.current.reload);
    act(() => result.current.refetch());
    expect(result.current).toMatchObject({ loading: true, error: null, profile: '' });
    await waitFor(() => expect(result.current.summary).toEqual(summary));

    const empty = {
      loading: false,
      error: null,
      summary: null,
      objectives: null,
      data: { summary: null, objectives: null },
    };
    rerender({ id: 'oracle', enabled: false });
    expect(result.current).toMatchObject(empty);
    rerender({ id: null, enabled: true });
    expect(result.current).toMatchObject(empty);
    expect(fetchMock).toHaveBeenCalledTimes(4);
  });

  it('ignores a stale response after changing agent/profile and a pending response after unmount', async () => {
    let finish!: (response: Response) => void;
    const pending = new Promise<Response>((resolve) => {
      finish = resolve;
    });
    fetchMock.mockImplementationOnce(() => pending);
    const { rerender, result, unmount } = renderHook(
      ({ id, profile }) => useAgentSkillsForProfile(id, profile),
      { initialProps: { id: 'oracle', profile: 'completeautomate' } }
    );
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    rerender({ id: 'code-analyst', profile: 'admin' });
    await waitFor(() => expect(result.current.summary).toEqual(summary));
    const current = result.current;
    await act(async () => finish(Response.json({ ...summary, agent_id: 'stale' })));
    expect(result.current).toBe(current);

    let finishAfterUnmount!: (response: Response) => void;
    fetchMock.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          finishAfterUnmount = resolve;
        })
    );
    rerender({ id: 'oracle', profile: 'admin' });
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(6));
    unmount();
    await act(async () => finishAfterUnmount(Response.json(summary)));
  });
});
