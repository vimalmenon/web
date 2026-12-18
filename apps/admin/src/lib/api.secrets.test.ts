import { describe, expect, expectTypeOf, it, vi } from 'vitest';
import { createSecret, deleteSecret, listSecrets, rotateSecret, type SecretMetadata } from './api';

vi.mock('./helios', () => ({
  API_BASE: 'https://focus.test',
  apiHeaders: vi.fn().mockResolvedValue({ 'Content-Type': 'application/json' }),
}));

const endpoint = 'https://focus.test/api/v1/secrets';
const headers = { 'Content-Type': 'application/json' };
const secret = {
  name: 'API_KEY',
  version: 1,
  created_at: '2026-12-19T00:00:00Z',
  updated_at: null,
};
const mockFetch = (response: Response) => vi.fn<typeof fetch>().mockResolvedValue(response);

describe('secrets API', () => {
  it('exposes only the metadata fields returned by the API', () => {
    expectTypeOf<SecretMetadata>().toEqualTypeOf<{
      name: string;
      version: number;
      created_at?: string | null;
      updated_at?: string | null;
    }>();
  });

  it('GETs secrets and unwraps the secrets envelope', async () => {
    const fetchImpl = mockFetch(Response.json({ secrets: [secret], count: 1 }));

    await expect(listSecrets(fetchImpl)).resolves.toStrictEqual([secret]);
    expect(fetchImpl).toHaveBeenCalledWith(endpoint, { headers });
  });

  it.each([
    { shape: 'a bare array', payload: [secret] },
    { shape: 'an items envelope', payload: { items: [secret] } },
  ])('lists secrets from $shape', async ({ payload }) => {
    const fetchImpl = mockFetch(Response.json(payload));

    await expect(listSecrets(fetchImpl)).resolves.toStrictEqual([secret]);
  });

  it('throws the list status on failure', async () => {
    const fetchImpl = mockFetch(new Response(null, { status: 503 }));

    await expect(listSecrets(fetchImpl)).rejects.toThrow('Failed to load secrets: 503');
  });

  it('POSTs the name and value as JSON and returns metadata', async () => {
    const fetchImpl = mockFetch(Response.json(secret, { status: 201 }));

    await expect(createSecret('API_KEY', 'example-value', fetchImpl)).resolves.toStrictEqual(
      secret
    );
    expect(fetchImpl).toHaveBeenCalledWith(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify({ name: 'API_KEY', value: 'example-value' }),
    });
  });

  it('POSTs to the named rotation endpoint and returns metadata', async () => {
    const rotated = { ...secret, version: 2, updated_at: '2026-12-19T01:00:00Z' };
    const fetchImpl = mockFetch(Response.json(rotated));

    await expect(rotateSecret('API_KEY', fetchImpl)).resolves.toStrictEqual(rotated);
    expect(fetchImpl).toHaveBeenCalledWith(`${endpoint}/API_KEY/rotate`, {
      method: 'POST',
      headers,
    });
  });

  it('DELETEs the named secret and resolves without metadata', async () => {
    const fetchImpl = mockFetch(new Response(null, { status: 204 }));

    await expect(deleteSecret('API_KEY', fetchImpl)).resolves.toBeUndefined();
    expect(fetchImpl).toHaveBeenCalledWith(`${endpoint}/API_KEY`, { method: 'DELETE', headers });
  });

  it.each([
    {
      action: 'create',
      call: (fetchImpl: typeof fetch) => createSecret('API_KEY', 'value', fetchImpl),
    },
    { action: 'rotate', call: (fetchImpl: typeof fetch) => rotateSecret('API_KEY', fetchImpl) },
    { action: 'delete', call: (fetchImpl: typeof fetch) => deleteSecret('API_KEY', fetchImpl) },
  ])('throws the $action status on failure', async ({ action, call }) => {
    const fetchImpl = mockFetch(new Response(null, { status: 502 }));

    await expect(call(fetchImpl)).rejects.toThrow(`Failed to ${action} secret: 502`);
  });
});
