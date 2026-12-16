import { useCallback, useEffect, useRef, useState } from 'react';

export const DEFAULT_REFRESH_INTERVAL_MS = 60_000;
export const DEFAULT_FOCUS_DEBOUNCE_MS = 1_500;

export interface UseAutoRefreshOptions {
  intervalMs?: number;
  pauseWhenHidden?: boolean;
  focusDebounceMs?: number;
}

export interface AutoRefreshResult<T> {
  data: T | null;
  loading: boolean;
  refreshing: boolean;
  error: boolean;
  lastUpdated: number | null;
  refresh: () => Promise<void>;
}

export function useAutoRefresh<T>(
  fetcher: () => Promise<T>,
  options: UseAutoRefreshOptions = {}
): AutoRefreshResult<T> {
  const {
    intervalMs = DEFAULT_REFRESH_INTERVAL_MS,
    pauseWhenHidden = true,
    focusDebounceMs = DEFAULT_FOCUS_DEBOUNCE_MS,
  } = options;
  const fetcherRef = useRef(fetcher);
  const mountedRef = useRef(false);
  const inFlightRef = useRef<number | null>(null);
  const requestSequenceRef = useRef(0);
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<number | null>(null);

  useEffect(() => {
    fetcherRef.current = fetcher;
  }, [fetcher]);

  const refresh = useCallback(async () => {
    if (inFlightRef.current !== null) return;

    const requestId = ++requestSequenceRef.current;
    inFlightRef.current = requestId;
    setRefreshing(true);

    try {
      const result = await fetcherRef.current();
      if (mountedRef.current && requestSequenceRef.current === requestId) {
        setData(result);
        setError(false);
        setLastUpdated(Date.now());
      }
    } catch {
      if (mountedRef.current && requestSequenceRef.current === requestId) {
        setError(true);
      }
    } finally {
      if (inFlightRef.current === requestId) inFlightRef.current = null;
      if (mountedRef.current && requestSequenceRef.current === requestId) {
        setRefreshing(false);
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    void refresh();

    return () => {
      mountedRef.current = false;
    };
  }, [refresh]);

  useEffect(() => {
    let intervalId: number | undefined;
    let focusTimerId: number | undefined;
    const isHidden = () => pauseWhenHidden && document.visibilityState === 'hidden';
    const clearFocusTimer = () => {
      if (focusTimerId !== undefined) {
        window.clearTimeout(focusTimerId);
        focusTimerId = undefined;
      }
    };
    const armInterval = () => {
      if (intervalMs > 0 && !isHidden()) {
        intervalId = window.setInterval(() => {
          if (!isHidden()) void refresh();
        }, intervalMs);
      }
    };
    const clearInterval = () => {
      if (intervalId !== undefined) {
        window.clearInterval(intervalId);
        intervalId = undefined;
      }
    };
    const handleVisibilityChange = () => {
      clearFocusTimer();
      clearInterval();
      if (!isHidden()) {
        armInterval();
        void refresh();
      }
    };
    const handleFocus = () => {
      if (isHidden() || focusTimerId !== undefined) return;
      focusTimerId = window.setTimeout(() => {
        focusTimerId = undefined;
        if (!isHidden()) void refresh();
      }, focusDebounceMs);
    };

    armInterval();
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('focus', handleFocus);

    return () => {
      clearInterval();
      clearFocusTimer();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('focus', handleFocus);
    };
  }, [focusDebounceMs, intervalMs, pauseWhenHidden, refresh]);

  return { data, loading, refreshing, error, lastUpdated, refresh };
}
