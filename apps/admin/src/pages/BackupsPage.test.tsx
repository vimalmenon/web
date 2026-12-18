import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import BackupsPage from './BackupsPage';
import { listBackupHistory, type BackupHistoryItem } from '../lib/backups';
import { assertNoFixedWidths } from '../test-utils/responsiveClasses';

vi.mock('../lib/backups', () => ({
  listBackupHistory: vi.fn(),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const history: BackupHistoryItem[] = [
  {
    id: 'backup-1',
    name: 'homelab-backup-123',
    schedule: '0 2 * * *',
    status: 'success',
    created_at: '2026-12-13T02:01:00Z',
  },
  {
    id: 'backup-2',
    name: 'homelab-backup-124',
    status: 'failed',
    created_at: '2026-12-14T02:01:00Z',
  },
];

describe('BackupsPage', () => {
  it('renders backup history rows in an overflow-x-auto table widget', async () => {
    vi.mocked(listBackupHistory).mockResolvedValueOnce(history);

    const { container } = render(<BackupsPage />);

    expect(await screen.findByText('homelab-backup-123')).toBeTruthy();
    expect(screen.getByText('homelab-backup-124')).toBeTruthy();

    const table = screen.getByRole('table');
    const scroller = table.closest('.overflow-x-auto');
    expect(scroller).not.toBeNull();
    expect(scroller?.contains(table)).toBe(true);
    expect(screen.getByRole('columnheader', { name: 'Name' })).toBeTruthy();
    expect(screen.getByRole('rowheader', { name: 'homelab-backup-123' })).toBeTruthy();
    expect(screen.getByText('0 2 * * *')).toBeTruthy();
    assertNoFixedWidths(container);
  });

  it('conveys backup status with a text label as well as colour', async () => {
    vi.mocked(listBackupHistory).mockResolvedValueOnce(history);

    render(<BackupsPage />);

    const success = await screen.findByText('Success');
    const failed = screen.getByText('Failed');
    expect(success.textContent).toBe('Success');
    expect(success.className).toContain('text-success-dark');
    expect(success.className).toContain('border-success');
    expect(failed.textContent).toBe('Failed');
    expect(failed.className).toContain('text-danger');
    expect(failed.className).toContain('border-danger');
  });

  it('maps pending and unknown statuses to readable text labels', async () => {
    vi.mocked(listBackupHistory).mockResolvedValueOnce([
      { id: 'backup-3', name: 'homelab-backup-125', status: 'restore_requested' },
      { id: 'backup-4', name: 'homelab-backup-126', status: 'weird-state' },
      { id: 'backup-5', name: 'homelab-backup-127' },
    ]);

    render(<BackupsPage />);

    expect(await screen.findByText('Pending')).toBeTruthy();
    expect(screen.getByText('weird-state')).toBeTruthy();
    expect(screen.getByText('Unknown')).toBeTruthy();
  });

  it('renders the shared EmptyNote component when backup history is empty', async () => {
    vi.mocked(listBackupHistory).mockResolvedValueOnce([]);

    render(<BackupsPage />);

    const note = await screen.findByText('No backups yet.');
    expect(screen.getByRole('status')).toBe(note);
    expect(note.tagName).toBe('P');
    expect(note.className).toContain('border-dashed');
    expect(screen.queryByRole('table')).toBeNull();
  });

  it('shows the shared ErrorNote and retries loading', async () => {
    vi.mocked(listBackupHistory)
      .mockRejectedValueOnce(new Error('upstream down'))
      .mockResolvedValueOnce(history);

    render(<BackupsPage />);

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('Unable to load backup history.');
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('homelab-backup-123')).toBeTruthy();
    expect(listBackupHistory).toHaveBeenCalledTimes(2);
  });
});
