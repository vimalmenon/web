import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fetchAuthSession } from 'aws-amplify/auth';
import { getCognitoGroups } from './cognito';

vi.mock('aws-amplify', () => ({ Amplify: { configure: vi.fn() } }));
vi.mock('aws-amplify/auth', () => ({
  fetchAuthSession: vi.fn(),
  getCurrentUser: vi.fn(),
  signInWithRedirect: vi.fn(),
  signOut: vi.fn(),
}));

beforeEach(() => {
  vi.clearAllMocks();
});

describe('getCognitoGroups', () => {
  it('returns groups from an ID token array', async () => {
    vi.mocked(fetchAuthSession).mockResolvedValue({
      tokens: { idToken: { payload: { 'cognito:groups': ['QA', 'Sophia'] } } },
    } as never);

    await expect(getCognitoGroups()).resolves.toEqual(['QA', 'Sophia']);
  });

  it('parses comma and space separated groups', async () => {
    vi.mocked(fetchAuthSession).mockResolvedValue({
      tokens: { idToken: { payload: { 'cognito:groups': 'QA, Sophia Admin' } } },
    } as never);

    await expect(getCognitoGroups()).resolves.toEqual(['QA', 'Sophia', 'Admin']);
  });

  it.each([
    { tokens: undefined },
    { tokens: { idToken: undefined } },
    { tokens: { idToken: { payload: {} } } },
  ])('returns [] when the group claim is missing: %j', async (session) => {
    vi.mocked(fetchAuthSession).mockResolvedValue(session as never);
    await expect(getCognitoGroups()).resolves.toEqual([]);
  });

  it('returns [] when fetching the session fails', async () => {
    vi.mocked(fetchAuthSession).mockRejectedValue(new Error('offline'));
    await expect(getCognitoGroups()).resolves.toEqual([]);
  });
});
