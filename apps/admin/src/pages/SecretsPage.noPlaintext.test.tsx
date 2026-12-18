import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../lib/api', () => ({
  listSecrets: vi.fn(),
  createSecret: vi.fn(),
  rotateSecret: vi.fn(),
  deleteSecret: vi.fn(),
}));

import { createSecret, listSecrets, type SecretMetadata } from '../lib/api';
import SecretsPage from './SecretsPage';

const dbPassword = {
  name: 'db-password',
  version: 2,
  created_at: '2026-12-18T18:00:00Z',
  updated_at: '2026-12-18T18:05:00Z',
  path: '/',
  type: 'shared',
  comment: 'database password',
  masked_value: '••••••••',
  value_length: 18,
  used_by: [{ namespace: 'hestia', secret: 'db-creds' }],
} as unknown as SecretMetadata;

describe('SecretsPage no-plaintext rendering', () => {
  afterEach(() => {
    cleanup();
  });

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(listSecrets).mockResolvedValue([dbPassword]);
  });

  it('never renders secret value fields from list metadata', async () => {
    const leaky = {
      ...dbPassword,
      name: 'LEAKY_SECRET',
      value: 'plaintext-list-leak-111',
      secretValue: 'plaintext-list-leak-222',
    } as SecretMetadata;
    vi.mocked(listSecrets).mockResolvedValueOnce([dbPassword, leaky]);

    const { container } = render(<SecretsPage />);

    expect(await screen.findByText('db-password')).toBeTruthy();
    expect(screen.getByText('LEAKY_SECRET')).toBeTruthy();
    expect(screen.queryByText('plaintext-list-leak-111')).toBeNull();
    expect(screen.queryByText('plaintext-list-leak-222')).toBeNull();
    expect(document.body.textContent).not.toContain('plaintext-list-leak-111');
    expect(document.body.textContent).not.toContain('plaintext-list-leak-222');
    expect(container.textContent).not.toContain('plaintext-list-leak');
  });

  it('clears the secret value on create success and never renders it in the refreshed list', async () => {
    const created: SecretMetadata = {
      ...dbPassword,
      name: 'api-key',
      version: 1,
    };
    vi.mocked(listSecrets)
      .mockResolvedValueOnce([dbPassword])
      .mockResolvedValueOnce([created, dbPassword]);
    vi.mocked(createSecret).mockResolvedValueOnce(created);

    render(<SecretsPage />);
    await screen.findByText('db-password');

    fireEvent.change(screen.getByLabelText('Secret name'), { target: { value: 'api-key' } });
    fireEvent.change(screen.getByLabelText('Secret value'), {
      target: { value: 'super-secret-plaintext-99' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Create secret' }));

    expect(await screen.findByText('api-key')).toBeTruthy();
    expect(createSecret).toHaveBeenCalledWith('api-key', 'super-secret-plaintext-99');
    expect((screen.getByLabelText('Secret value') as HTMLInputElement).value).toBe('');
    expect(screen.queryByText('super-secret-plaintext-99')).toBeNull();
    expect(document.body.textContent).not.toContain('super-secret-plaintext-99');
    expect(listSecrets).toHaveBeenCalledTimes(2);
  });
});
