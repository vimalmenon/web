/** Typed admin client for Hestia backup list/create/restore/download endpoints. */
import { unwrapListResponse } from './api';
import { API_BASE, apiHeaders } from './helios';

export interface BackupHistoryItem {
  id?: string;
  name: string;
  schedule?: string | null;
  status?: string;
  healthy?: boolean;
  created_at?: string | null;
  updated_at?: string | null;
  [key: string]: unknown;
}

export interface BackupListResponse {
  items: BackupHistoryItem[];
  total?: number;
}

export const BACKUPS_URL = `${API_BASE}/api/v1/backups`;

/** Fetch backup history and unwrap the FastAPI `{ items: [...] }` list response. */
export async function listBackupHistory(
  fetchImpl: typeof fetch = fetch
): Promise<BackupHistoryItem[]> {
  const resp = await fetchImpl(BACKUPS_URL, { headers: await apiHeaders() });
  if (!resp.ok) {
    throw new Error(`Failed to load backup history: ${resp.status}`);
  }
  return unwrapListResponse<BackupHistoryItem>(await resp.json());
}

/** Request a new backup. */
export async function createBackup(fetchImpl: typeof fetch = fetch): Promise<BackupHistoryItem> {
  const resp = await fetchImpl(BACKUPS_URL, {
    method: 'POST',
    headers: await apiHeaders(),
  });
  if (!resp.ok) {
    throw new Error(`Failed to create backup: ${resp.status}`);
  }
  return (await resp.json()) as BackupHistoryItem;
}

/** Restore a backup by id. */
export async function restoreBackup(
  backupId: string,
  fetchImpl: typeof fetch = fetch
): Promise<BackupHistoryItem> {
  const resp = await fetchImpl(`${BACKUPS_URL}/${encodeURIComponent(backupId)}/restore`, {
    method: 'POST',
    headers: await apiHeaders(),
  });
  if (!resp.ok) {
    throw new Error(`Failed to restore backup: ${resp.status}`);
  }
  return (await resp.json()) as BackupHistoryItem;
}

/** Download metadata URL for a backup by id. */
export function backupDownloadUrl(backupId: string): string {
  return `${BACKUPS_URL}/${encodeURIComponent(backupId)}/download`;
}
