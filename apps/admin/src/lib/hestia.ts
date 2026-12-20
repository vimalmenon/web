import { apiHeaders, SOPHIA_BASE, type GroomingStatusSummary } from './helios';

export type { GroomingStatusSummary };

export interface HestiaGroomingStatusListResponse {
  items: GroomingStatusSummary[];
}

export async function getHestiaGroomingStatusList(): Promise<GroomingStatusSummary[]> {
  const resp = await fetch(`${SOPHIA_BASE}/po/grooming/status`, { headers: await apiHeaders() });
  if (!resp.ok) throw new Error(`Grooming status failed: ${resp.status}`);

  let payload: unknown;
  try {
    payload = await resp.json();
  } catch {
    console.warn('Grooming status response could not be parsed as JSON');
    return [];
  }

  const items =
    payload && typeof payload === 'object' && !Array.isArray(payload) && 'items' in payload
      ? payload.items
      : undefined;
  if (!Array.isArray(items)) {
    console.warn('Grooming status response is missing an items array');
    return [];
  }

  return items.filter(
    (item): item is GroomingStatusSummary =>
      item !== null && typeof item === 'object' && !Array.isArray(item)
  );
}

export const getGroomingStatusList = getHestiaGroomingStatusList;
export const fetchGroomingStatus = getHestiaGroomingStatusList;
export const getHestiaGroomingStatus = getHestiaGroomingStatusList;
