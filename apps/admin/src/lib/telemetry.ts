import { API_BASE, apiHeaders } from './helios';

export async function trackEvent(event: string, meta?: Record<string, unknown>): Promise<void> {
  try {
    await fetch(`${API_BASE}/api/v1/telemetry`, {
      method: 'POST',
      headers: await apiHeaders(),
      body: JSON.stringify({ event, meta }),
    });
  } catch {
    // Telemetry is best-effort; never surface errors to the user.
  }
}
