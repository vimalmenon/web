import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { listBackupHistory, type BackupHistoryItem } from '../lib/backups';
import BackupsPage from './BackupsPage';

vi.mock('../lib/backups', () => ({
  backupDownloadUrl: vi.fn(() => '/api/backups/b1/download'),
  createBackup: vi.fn(),
  listBackupHistory: vi.fn(),
  restoreBackup: vi.fn(),
}));

const nightly: BackupHistoryItem = { id: 'b1', name: 'Nightly' };

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

function expectNoLoadingPlaceholder(container: HTMLElement) {
  for (const element of container.querySelectorAll('div,span,p')) {
    expect(element.textContent?.trim()).not.toMatch(/^loading(\.{0,3}|…)$/i);
  }
}

beforeEach(() => vi.resetAllMocks());
afterEach(cleanup);

describe('BackupsPage placeholders', () => {
  it('uses the shared Skeleton instead of ad-hoc loading text', async () => {
    const request = deferred<BackupHistoryItem[]>();
    vi.mocked(listBackupHistory).mockReturnValueOnce(request.promise);
    const { container } = render(<BackupsPage />);

    const skeleton = screen.getByRole('status', { name: 'Loading backups' });
    expect(skeleton.getAttribute('aria-busy')).toBe('true');
    expect(screen.queryByText(/^Loading\.{0,3}$/)).toBeNull();
    expect(screen.queryByText('Loading...')).toBeNull();
    expect(screen.queryByText('Loading…')).toBeNull();
    expectNoLoadingPlaceholder(container);

    request.resolve([nightly]);
    expect(await screen.findByRole('table')).toBeTruthy();
  });

  it('uses the shared ErrorNote and loads the table after retrying', async () => {
    const retry = deferred<BackupHistoryItem[]>();
    vi.mocked(listBackupHistory)
      .mockRejectedValueOnce(new Error('Service unavailable'))
      .mockReturnValueOnce(retry.promise);
    const { container } = render(<BackupsPage />);

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('Could not load backup history: Service unavailable');
    expect(alert.classList.contains('rounded-card')).toBe(true);
    expectNoLoadingPlaceholder(container);

    fireEvent.click(within(alert).getByRole('button', { name: 'Retry' }));
    expectNoLoadingPlaceholder(container);
    retry.resolve([nightly]);

    expect(await screen.findByRole('table')).toBeTruthy();
    expect(screen.queryByText('Loading...')).toBeNull();
  });
});
