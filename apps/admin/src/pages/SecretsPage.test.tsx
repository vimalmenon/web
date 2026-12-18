import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../lib/api', () => ({
  listSecrets: vi.fn(),
  createSecret: vi.fn(),
  rotateSecret: vi.fn(),
  deleteSecret: vi.fn(),
}));

import { createSecret, deleteSecret, listSecrets, rotateSecret } from '../lib/api';
import SecretsPage from './SecretsPage';

describe('SecretsPage error handling', () => {
  afterEach(() => {
    cleanup();
  });

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(listSecrets).mockResolvedValue([{ name: 'db-password', version: 1 }]);
  });

  it('renders ErrorNote when creating a secret fails', async () => {
    vi.mocked(createSecret).mockRejectedValueOnce(new Error('create broke'));
    render(<SecretsPage />);
    await screen.findByText('db-password');

    fireEvent.change(screen.getByLabelText('Secret name'), { target: { value: 'api-key' } });
    fireEvent.change(screen.getByLabelText('Secret value'), { target: { value: 'shh' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create secret' }));

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('create broke');
    expect(screen.getByLabelText('Secret name')).toBeTruthy();
  });

  it('renders ErrorNote when rotating a secret fails', async () => {
    vi.mocked(rotateSecret).mockRejectedValueOnce(new Error('rotate broke'));
    render(<SecretsPage />);
    await screen.findByText('db-password');

    fireEvent.click(screen.getByRole('button', { name: 'Rotate db-password' }));

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('rotate broke');
    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: 'Rotate db-password' }).hasAttribute('disabled')
      ).toBe(false)
    );
  });

  it('renders ErrorNote when deleting a secret fails', async () => {
    vi.mocked(deleteSecret).mockRejectedValueOnce(new Error('delete broke'));
    render(<SecretsPage />);
    await screen.findByText('db-password');

    fireEvent.click(screen.getByRole('button', { name: 'Delete db-password' }));

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('delete broke');
  });
});
