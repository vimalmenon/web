import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  backupDownloadUrl,
  createBackup,
  listBackupHistory,
  restoreBackup,
  type BackupHistoryItem,
} from '../lib/backups';
import BackupsPage from './BackupsPage';

vi.mock('../lib/backups', () => ({
  backupDownloadUrl: vi.fn(),
  createBackup: vi.fn(),
  listBackupHistory: vi.fn(),
  restoreBackup: vi.fn(),
}));

const nightly: BackupHistoryItem = {
  id: 'b1',
  name: 'Nightly',
  schedule: 'Daily',
  status: 'completed',
  created_at: '2026-12-18T18:00:00Z',
};

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(listBackupHistory).mockResolvedValue([nightly]);
  vi.mocked(backupDownloadUrl).mockImplementation((id) => `/api/backups/${id}/download`);
});

afterEach(cleanup);

describe('BackupsPage', () => {
  it('shows a loading skeleton while backup history is pending', async () => {
    const request = deferred<BackupHistoryItem[]>();
    vi.mocked(listBackupHistory).mockReturnValueOnce(request.promise);
    render(<BackupsPage />);

    expect(screen.getByRole('status', { name: 'Loading backups' })).toBeTruthy();
    expect(screen.queryByRole('table')).toBeNull();

    request.resolve([nightly]);
    expect(await screen.findByRole('table')).toBeTruthy();
  });

  it('reports a load failure and retries backup history', async () => {
    vi.mocked(listBackupHistory).mockRejectedValueOnce(new Error('Service unavailable'));
    render(<BackupsPage />);

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('Could not load backup history: Service unavailable');
    fireEvent.click(within(alert).getByRole('button', { name: 'Retry' }));

    expect(await screen.findByText('Nightly')).toBeTruthy();
    expect(listBackupHistory).toHaveBeenCalledTimes(2);
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('renders backup details and links to the download when an ID exists', async () => {
    vi.mocked(listBackupHistory).mockResolvedValueOnce([
      nightly,
      { name: 'Legacy', healthy: false },
    ]);
    render(<BackupsPage />);

    const row = within(await screen.findByRole('row', { name: /Nightly/ }));
    expect(row.getByRole('cell', { name: 'Nightly' })).toBeTruthy();
    expect(row.getByRole('cell', { name: 'completed' })).toBeTruthy();
    expect(row.getByRole('cell', { name: 'Daily' })).toBeTruthy();
    expect(row.getByRole('cell', { name: nightly.created_at ?? '' })).toBeTruthy();
    expect(row.getByRole('link', { name: 'Download Nightly' }).getAttribute('href')).toBe(
      '/api/backups/b1/download'
    );

    const legacy = within(screen.getByRole('row', { name: /Legacy/ }));
    expect(legacy.getByRole('cell', { name: 'Manual' })).toBeTruthy();
    expect(legacy.getByRole('cell', { name: 'unhealthy' })).toBeTruthy();
    expect(legacy.getByRole('button', { name: 'Restore Legacy' }).hasAttribute('disabled')).toBe(
      true
    );
    expect(legacy.queryByRole('link', { name: 'Download Legacy' })).toBeNull();
  });

  it('does not use fixed pixel width classes in the loaded layout', async () => {
    const { container } = render(<BackupsPage />);
    await screen.findByRole('table');

    const fixedWidth = /(?:^|\s)-?(?:w|min-w|max-w|basis)-\[\d+(?:\.\d+)?px\]/;
    for (const element of container.querySelectorAll('[class]')) {
      expect(element.getAttribute('class')).not.toMatch(fixedWidth);
    }
  });

  it('wraps the backup history table in a horizontal scroll container', async () => {
    render(<BackupsPage />);

    const table = await screen.findByRole('table');
    expect(table.parentElement?.closest('.overflow-x-auto')).toBeTruthy();
  });

  it('disables the trigger while the backup is starting and reloads after success', async () => {
    const request = deferred<BackupHistoryItem>();
    const newBackup = { id: 'b2', name: 'On demand' };
    vi.mocked(createBackup).mockReturnValueOnce(request.promise);
    vi.mocked(listBackupHistory)
      .mockResolvedValueOnce([nightly])
      .mockResolvedValueOnce([newBackup, nightly]);
    render(<BackupsPage />);
    await screen.findByText('Nightly');

    fireEvent.click(screen.getByRole('button', { name: 'Trigger backup' }));

    const trigger = screen.getByRole('button', { name: 'Starting backup…' });
    expect(trigger.hasAttribute('disabled')).toBe(true);
    fireEvent.click(trigger);
    expect(createBackup).toHaveBeenCalledTimes(1);
    expect(listBackupHistory).toHaveBeenCalledTimes(1);

    request.resolve(newBackup);
    expect(await screen.findByText('On demand')).toBeTruthy();
    expect(listBackupHistory).toHaveBeenCalledTimes(2);
    expect(screen.getByRole('button', { name: 'Trigger backup' }).hasAttribute('disabled')).toBe(
      false
    );
  });

  it('reports a backup trigger failure', async () => {
    vi.mocked(createBackup).mockRejectedValueOnce(new Error('Backup queue unavailable'));
    render(<BackupsPage />);
    await screen.findByText('Nightly');

    const trigger = screen.getByRole('button', { name: 'Trigger backup' });
    expect(trigger.className).toContain('min-h-11');
    expect(trigger.className).toContain('w-full');
    expect(trigger.className).toContain('sm:w-auto');
    fireEvent.click(trigger);

    expect((await screen.findByRole('alert')).textContent).toContain('Backup queue unavailable');
    expect(listBackupHistory).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'Trigger backup' }).hasAttribute('disabled')).toBe(
      false
    );
  });

  it('can cancel a restore and reloads history only after a confirmed restore finishes', async () => {
    const request = deferred<BackupHistoryItem>();
    vi.mocked(restoreBackup).mockReturnValueOnce(request.promise);
    render(<BackupsPage />);
    const restore = await screen.findByRole('button', { name: 'Restore Nightly' });

    fireEvent.click(restore);
    const warning = 'Restore backup "Nightly"? This overwrites current data.';
    expect(screen.getByText(warning)).toBeTruthy();
    expect(restoreBackup).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByText(warning)).toBeNull();
    expect(restoreBackup).not.toHaveBeenCalled();

    fireEvent.click(restore);
    const confirm = screen.getByRole('button', { name: 'Confirm restore Nightly' });
    fireEvent.click(confirm);

    expect(restoreBackup).toHaveBeenCalledExactlyOnceWith('b1');
    expect(confirm.textContent).toBe('Restoring…');
    expect(confirm.hasAttribute('disabled')).toBe(true);
    expect(screen.getByRole('button', { name: 'Cancel' }).hasAttribute('disabled')).toBe(true);
    expect(listBackupHistory).toHaveBeenCalledTimes(1);

    request.resolve(nightly);
    await waitFor(() => {
      expect(listBackupHistory).toHaveBeenCalledTimes(2);
      expect(screen.queryByText(warning)).toBeNull();
      expect(screen.getByRole('button', { name: 'Restore Nightly' }).hasAttribute('disabled')).toBe(
        false
      );
    });
  });

  it('reports a restore failure and keeps the confirmation open for retry', async () => {
    vi.mocked(restoreBackup).mockRejectedValueOnce(new Error('Snapshot unavailable'));
    render(<BackupsPage />);
    fireEvent.click(await screen.findByRole('button', { name: 'Restore Nightly' }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirm restore Nightly' }));

    expect((await screen.findByRole('alert')).textContent).toContain('Snapshot unavailable');
    expect(
      screen.getByRole('button', { name: 'Confirm restore Nightly' }).hasAttribute('disabled')
    ).toBe(false);
    expect(listBackupHistory).toHaveBeenCalledTimes(1);
  });

  it('shows the empty backup history message', async () => {
    vi.mocked(listBackupHistory).mockResolvedValueOnce([]);
    render(<BackupsPage />);

    expect(
      await screen.findByText('No backups yet. Trigger a backup to get started.')
    ).toBeTruthy();
    expect(screen.queryByRole('table')).toBeNull();
  });
});
