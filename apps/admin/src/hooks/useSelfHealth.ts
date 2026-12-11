import { useCallback, useEffect, useState } from 'react';

import { getSelfHealth } from '../lib/helios';
import type { SelfHealth } from '../lib/helios';

/**
 * Poll Hestia's self-health endpoint and expose the latest report. Fetches
 * immediately on mount, then re-polls on `intervalMs`. `loading` is true only
 * until the first fetch resolves, so subsequent polls never flash a skeleton.
 */
export function useSelfHealth(intervalMs = 15000) {
  const [health, setHealth] = useState<SelfHealth | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<number | null>(null);

  const refresh = useCallback(async () => {
    setError(null);
    try {
      setHealth(await getSelfHealth());
      setLastUpdated(Date.now());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load self-health');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
    const interval = window.setInterval(() => void refresh(), intervalMs);
    return () => window.clearInterval(interval);
  }, [intervalMs, refresh]);

  return { health, loading, error, lastUpdated, refresh };
}
