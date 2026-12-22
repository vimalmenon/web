import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('aws-amplify/auth', () => ({ fetchAuthSession: vi.fn() }));

import { getAgentLessonPrecedence } from './agentSelfImprovement';
import { API_BASE } from './helios';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('getAgentLessonPrecedence', () => {
  it('requests profile-scoped precedence and returns the JSON', async () => {
    const response = {
      agent_id: 'ux-designer',
      profile_id: 'completeautomate',
      precedence: ['profile', 'role', 'shared'],
      groups: [],
      items: [],
    };
    const fetchMock = vi.fn().mockResolvedValue(Response.json(response));
    vi.stubGlobal('fetch', fetchMock);

    await expect(getAgentLessonPrecedence('ux-designer', 'completeautomate')).resolves.toEqual(
      response
    );
    expect(fetchMock).toHaveBeenCalledWith(
      `${API_BASE}/api/v1/agent-lessons/ux-designer/precedence?profile_id=completeautomate`,
      expect.any(Object)
    );
  });

  it('omits the query string when no profile is provided', async () => {
    const fetchMock = vi.fn().mockResolvedValue(Response.json({}));
    vi.stubGlobal('fetch', fetchMock);

    await getAgentLessonPrecedence('ux-designer');

    expect(fetchMock).toHaveBeenCalledWith(
      `${API_BASE}/api/v1/agent-lessons/ux-designer/precedence`,
      expect.any(Object)
    );
  });

  it('throws an error with the response status on failure', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 503 })));

    await expect(getAgentLessonPrecedence('ux-designer')).rejects.toThrow(
      new Error('Unable to load agent lesson precedence (503)')
    );
  });
});
