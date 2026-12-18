import { describe, expect, it, vi } from 'vitest';
import { createSecret, deleteSecret, listSecrets, rotateSecret } from './api';

vi.mock('./helios', () => ({
  API_BASE: 'https://focus.test',
  apiHeaders: vi.fn().mockResolvedValue({ 'Content-Type': 'application/json' }),
}));

const url = 'https://focus.test/api/v1/secrets';
const headers = { 'Content-Type': 'application/json' };
const metadata = {
  name: 'API_KEY',
  key: 'API_KEY',
  path: '/hestia',
  type: 'shared',
  version: 3,
  created_at: '2026-01-01T00:00:00+00:00',
  updated_at: '2026-01-02T00:00:00+00:00',
  comment: '',
  masked_value: '****',
  value_length: 5,
  used_by: [],
};
const rawSecret = { ...metadata, value: 'super-secret' };
const mockFetch = (response: Response) => vi.fn<typeof fetch>().mockResolvedValue(response);

describe('listSecrets', () => {
  it('gets the secrets envelope and strips the raw value', async () => {
    const fetchImpl = mockFetch(Response.json({ secrets: [rawSecret] }));

    const result = await listSecrets(fetchImpl);
    expect(fetchImpl).toHaveBeenCalledWith(url, { method: 'GET', headers });
    expect(result).toEqual([metadata]);
    expect(JSON.stringify(result)).not.toContain('super-secret');
  });

  it('accepts an items envelope and allowlists nested usage fields', async () => {
    const usage = { namespace: 'admin', secret: 'API_KEY' };
    const fetchImpl = mockFetch(
      Response.json({
        items: [
          {
            ...rawSecret,
            secret_value: 'super-secret',
            plaintext: 'super-secret',
            used_by: [{ ...usage, plaintext: 'super-secret' }, null, { namespace: 'invalid' }],
          },
        ],
      })
    );

    await expect(listSecrets(fetchImpl)).resolves.toEqual([{ ...metadata, used_by: [usage] }]);
  });

  it('uses the server detail on failure', async () => {
    const fetchImpl = mockFetch(
      Response.json({ detail: 'secret store unavailable' }, { status: 503 })
    );
    await expect(listSecrets(fetchImpl)).rejects.toThrow('secret store unavailable');
  });

  it('uses the HTTP status when the error body is not JSON', async () => {
    const fetchImpl = mockFetch(new Response('Bad Gateway', { status: 502 }));
    await expect(listSecrets(fetchImpl)).rejects.toThrow('Failed to load secrets: 502');
  });
});

it('creates a secret with the supplied JSON and returns only metadata', async () => {
  const input = { name: 'API_KEY', key: 'API_KEY', path: '/hestia', type: 'shared', comment: '' };
  const fetchImpl = mockFetch(Response.json({ ...rawSecret, name: null }, { status: 201 }));

  await expect(createSecret(input, fetchImpl)).resolves.toEqual(metadata);
  expect(fetchImpl).toHaveBeenCalledWith(url, {
    method: 'POST',
    headers,
    body: JSON.stringify(input),
  });
});

it('rotates a secret with the supplied JSON and returns only metadata', async () => {
  const input = { version: 3, comment: 'scheduled rotation' };
  const rotated = { ...metadata, version: 4, comment: input.comment };
  const fetchImpl = mockFetch(Response.json({ ...rotated, value: 'super-secret' }));

  await expect(rotateSecret('API_KEY', input, fetchImpl)).resolves.toEqual(rotated);
  expect(fetchImpl).toHaveBeenCalledWith(`${url}/API_KEY/rotate`, {
    method: 'POST',
    headers,
    body: JSON.stringify(input),
  });
});

describe('deleteSecret', () => {
  it('deletes a secret and returns its name for a 204 response', async () => {
    const fetchImpl = mockFetch(new Response(null, { status: 204 }));

    await expect(deleteSecret('API_KEY', fetchImpl)).resolves.toEqual({
      name: 'API_KEY',
      deleted: true,
    });
    expect(fetchImpl).toHaveBeenCalledWith(`${url}/API_KEY`, { method: 'DELETE', headers });
  });

  it('encodes the requested name and uses the server name when present', async () => {
    const fetchImpl = mockFetch(Response.json({ name: 'canonical', value: 'super-secret' }));

    await expect(deleteSecret('team/API KEY', fetchImpl)).resolves.toEqual({
      name: 'canonical',
      deleted: true,
    });
    expect(fetchImpl).toHaveBeenCalledWith(`${url}/team%2FAPI%20KEY`, {
      method: 'DELETE',
      headers,
    });
  });

  it('uses the requested name when a successful response has no JSON body', async () => {
    const fetchImpl = mockFetch(new Response(null));
    await expect(deleteSecret('API_KEY', fetchImpl)).resolves.toEqual({
      name: 'API_KEY',
      deleted: true,
    });
  });

  it('throws the server detail on failure', async () => {
    const fetchImpl = mockFetch(Response.json({ detail: 'secret is in use' }, { status: 409 }));
    await expect(deleteSecret('API_KEY', fetchImpl)).rejects.toThrow('secret is in use');
  });
});
