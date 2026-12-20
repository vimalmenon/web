import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import BackupsPage from './BackupsPage';

const listBackupHistory = vi.hoisted(() =>
  vi.fn<() => Promise<never>>().mockRejectedValue(new Error('Service unavailable'))
);

vi.mock('../lib/backups', () => ({
  backupDownloadUrl: vi.fn(),
  createBackup: vi.fn(),
  listBackupHistory,
  restoreBackup: vi.fn(),
}));

afterEach(cleanup);

describe('BackupsPage rejection state', () => {
  it('renders the shared ErrorNote with a Retry button when the list client rejects', async () => {
    render(<BackupsPage />);

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('Could not load backup history: Service unavailable');
    expect(within(alert).getByRole('button', { name: 'Retry' })).toBeTruthy();

    expect(listBackupHistory).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('table')).toBeNull();
    expect(screen.queryByText('No backups yet. Trigger a backup to get started.')).toBeNull();
  });
});
