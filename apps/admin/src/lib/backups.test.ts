import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('./helios', () => ({
  API_BASE: 'https://focus.test',
  apiHeaders: vi.fn().mockResolvedValue({ 'Content-Type': 'application/json' }),
}));

import {
  BACKUPS_URL,
  backupDownloadUrl,
  createBackup,
  listBackupHistory,
  restoreBackup,
} from './backups';

describe('backups client', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('unwraps .items from the backup history ListResponse', async () => {
    const items = [
      {
        name: 'daily',
        schedule: '0 2 * * *',
        status: 'success',
        healthy: true,
        created_at: '2026-01-01T00:00:00+00:00',
        updated_at: '2026-01-01T00:00:00+00:00',
      },
    ];
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify({ items, total: 1 }), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    const result = await listBackupHistory();

    expect(result).toEqual(items);
    expect(fetchMock.mock.calls[0][0]).toBe(BACKUPS_URL);
  });

  it('returns [] for empty backup history so the page never blanks', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValue(new Response(JSON.stringify({ items: [], total: 0 }), { status: 200 }))
    );

    await expect(listBackupHistory()).resolves.toEqual([]);
  });

  it('propagates errors from history fetch', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{}', { status: 503 })));

    await expect(listBackupHistory()).rejects.toThrow('Failed to load backup history: 503');
  });

  it('posts create and restore actions and builds the download url', async () => {
    const fetchMock = vi.fn().mockImplementation(() =>
      Promise.resolve(
        new Response(JSON.stringify({ id: 'backup-1', name: 'backup-1', status: 'requested' }), {
          status: 201,
        })
      )
    );
    vi.stubGlobal('fetch', fetchMock);

    const created = await createBackup();
    const restored = await restoreBackup('backup-1');

    expect(created.status).toBe('requested');
    expect(restored.id).toBe('backup-1');
    expect(fetchMock.mock.calls[0][0]).toBe(BACKUPS_URL);
    expect(fetchMock.mock.calls[0][1]?.method).toBe('POST');
    expect(fetchMock.mock.calls[1][0]).toBe(`${BACKUPS_URL}/backup-1/restore`);
    expect(fetchMock.mock.calls[1][1]?.method).toBe('POST');
    expect(backupDownloadUrl('backup-1')).toBe(`${BACKUPS_URL}/backup-1/download`);
  });
});
