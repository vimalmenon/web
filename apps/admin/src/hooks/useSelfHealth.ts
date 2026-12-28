import { useCallback, useEffect, useRef, useState } from 'react';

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
  const mountedRef = useRef(true);

  const refresh = useCallback(async () => {
    setError(null);
    try {
      const result = await getSelfHealth();
      if (mountedRef.current) {
        setHealth(result);
        setLastUpdated(Date.now());
        setLoading(false);
      }
    } catch (e) {
      if (mountedRef.current) {
        setError(e instanceof Error ? e.message : 'Failed to load self-health');
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    void refresh();
    const interval = globalThis.setInterval(() => void refresh(), intervalMs);
    return () => {
      mountedRef.current = false;
      globalThis.clearInterval(interval);
    };
  }, [intervalMs, refresh]);

  return { health, loading, error, lastUpdated, refresh };
}
