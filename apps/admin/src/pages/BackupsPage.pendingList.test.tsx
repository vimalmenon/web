import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import BackupsPage from './BackupsPage';

const listBackupHistory = vi.hoisted(() =>
  vi.fn<() => Promise<never>>().mockReturnValue(new Promise<never>(() => {}))
);

vi.mock('../lib/backups', () => ({
  backupDownloadUrl: vi.fn(),
  createBackup: vi.fn(),
  listBackupHistory,
  restoreBackup: vi.fn(),
}));

afterEach(cleanup);

describe('BackupsPage pending state', () => {
  it('renders the shared Skeleton while the backup list request is pending', async () => {
    render(<BackupsPage />);

    expect(listBackupHistory).toHaveBeenCalledTimes(1);
    const status = await screen.findByRole('status', { name: 'Loading backups' });
    expect(status.isConnected).toBe(true);
    expect(status.getAttribute('aria-busy')).toBe('true');
    expect(screen.getByText('Loading backups')).toBeTruthy();
    expect(screen.queryByRole('table')).toBeNull();
    expect(screen.queryByText('No backups yet. Trigger a backup to get started.')).toBeNull();
  });
});
