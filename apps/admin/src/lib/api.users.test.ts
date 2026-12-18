import { describe, expect, it, vi } from 'vitest';
import { listUsers } from './api';

vi.mock('./helios', () => ({
  API_BASE: 'https://focus.test',
  apiHeaders: vi.fn().mockResolvedValue({ 'Content-Type': 'application/json' }),
}));

const user = {
  username: 'alice',
  email: 'a@x.test',
  status: 'CONFIRMED',
  enabled: true,
  groups: ['admin'],
  created_at: '2026-01-01T00:00:00+00:00',
};
const mockFetch = (response: Response) => vi.fn<typeof fetch>().mockResolvedValue(response);

describe('users API', () => {
  it('GETs admin users and unwraps the list response into an array', async () => {
    const fetchImpl = mockFetch(Response.json({ items: [user], total: 1 }));

    const result = await listUsers(fetchImpl);

    expect(fetchImpl).toHaveBeenCalledWith('https://focus.test/admin/users', {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
    });
    expect(result).toEqual([user]);
    expect(result[0].username).toBe('alice');
    expect(Array.isArray(result)).toBe(true);
  });

  it('returns an empty array when there are no items', async () => {
    const fetchImpl = mockFetch(Response.json({ items: [], total: 0 }));

    await expect(listUsers(fetchImpl)).resolves.toEqual([]);
  });

  it('supports a bare array', async () => {
    const fetchImpl = mockFetch(Response.json([user]));

    await expect(listUsers(fetchImpl)).resolves.toEqual([user]);
  });

  it('throws the backend error detail when available', async () => {
    const fetchImpl = mockFetch(Response.json({ detail: 'Users unavailable' }, { status: 503 }));

    await expect(listUsers(fetchImpl)).rejects.toThrow('Users unavailable');
  });

  it('falls back to the status when the error body is not JSON', async () => {
    const fetchImpl = mockFetch(new Response('Bad Gateway', { status: 502 }));

    await expect(listUsers(fetchImpl)).rejects.toThrow('Failed to load users: 502');
  });
});
