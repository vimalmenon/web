import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  DEFAULT_FOCUS_DEBOUNCE_MS,
  DEFAULT_REFRESH_INTERVAL_MS,
  useAutoRefresh,
} from './useAutoRefresh';

let visibilityState: DocumentVisibilityState = 'visible';

const setVisibility = (state: DocumentVisibilityState) => {
  visibilityState = state;
  Object.defineProperty(document, 'visibilityState', {
    configurable: true,
    get: () => visibilityState,
  });
};

const flushUpdates = async () => {
  await act(async () => {
    await Promise.resolve();
    await Promise.resolve();
  });
};

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  setVisibility('visible');
});

describe('useAutoRefresh', () => {
  it('loads data and records the last update', async () => {
    const fetcher = vi.fn().mockResolvedValue('value');
    const { result } = renderHook(() => useAutoRefresh(fetcher));

    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.data).toBe('value');
    expect(result.current.error).toBe(false);
    expect(result.current.lastUpdated).toEqual(expect.any(Number));
  });

  it('keeps initial errors without data', async () => {
    const fetcher = vi.fn().mockRejectedValue(new Error('boom'));
    const { result } = renderHook(() => useAutoRefresh(fetcher));

    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.data).toBeNull();
    expect(result.current.error).toBe(true);
    expect(result.current.refreshing).toBe(false);
  });

  it('polls without clearing the previous data', async () => {
    vi.useFakeTimers();
    let resolveSecond: (value: string) => void = () => undefined;
    const second = new Promise<string>((resolve) => {
      resolveSecond = resolve;
    });
    const fetcher = vi.fn().mockResolvedValueOnce('v1').mockReturnValueOnce(second);
    const { result } = renderHook(() =>
      useAutoRefresh(fetcher, { intervalMs: DEFAULT_REFRESH_INTERVAL_MS })
    );

    await flushUpdates();
    expect(result.current.data).toBe('v1');
    await act(async () => {
      await vi.advanceTimersByTimeAsync(DEFAULT_REFRESH_INTERVAL_MS);
    });

    expect(fetcher).toHaveBeenCalledTimes(2);
    expect(result.current.data).toBe('v1');
    expect(result.current.loading).toBe(false);
    expect(result.current.refreshing).toBe(true);

    await act(async () => {
      resolveSecond('v2');
      await second;
    });
    expect(result.current.data).toBe('v2');
  });

  it('pauses hidden polling and refreshes when visible again', async () => {
    vi.useFakeTimers();
    const fetcher = vi.fn().mockResolvedValueOnce('v1').mockResolvedValue('v2');
    const { result } = renderHook(() =>
      useAutoRefresh(fetcher, { intervalMs: DEFAULT_REFRESH_INTERVAL_MS })
    );
    await flushUpdates();
    expect(result.current.data).toBe('v1');

    act(() => {
      setVisibility('hidden');
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(DEFAULT_REFRESH_INTERVAL_MS * 3);
    });
    expect(fetcher).toHaveBeenCalledTimes(1);

    await act(async () => {
      setVisibility('visible');
      document.dispatchEvent(new Event('visibilitychange'));
      await Promise.resolve();
    });
    expect(fetcher).toHaveBeenCalledTimes(2);
    expect(result.current.data).toBe('v2');

    await act(async () => {
      await vi.advanceTimersByTimeAsync(DEFAULT_REFRESH_INTERVAL_MS);
    });
    expect(fetcher).toHaveBeenCalledTimes(3);
  });

  it('debounces focus refreshes and ignores hidden focus', async () => {
    vi.useFakeTimers();
    const fetcher = vi.fn().mockResolvedValue('value');
    const { result } = renderHook(() =>
      useAutoRefresh(fetcher, { focusDebounceMs: DEFAULT_FOCUS_DEBOUNCE_MS })
    );
    await flushUpdates();
    expect(result.current.loading).toBe(false);

    act(() => {
      window.dispatchEvent(new Event('focus'));
      window.dispatchEvent(new Event('focus'));
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(DEFAULT_FOCUS_DEBOUNCE_MS);
    });
    expect(fetcher).toHaveBeenCalledTimes(2);

    act(() => {
      setVisibility('hidden');
      window.dispatchEvent(new Event('focus'));
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(DEFAULT_FOCUS_DEBOUNCE_MS);
    });
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it('supports manual refresh and prevents overlapping requests', async () => {
    let resolveRequest: (value: string) => void = () => undefined;
    const pending = new Promise<string>((resolve) => {
      resolveRequest = resolve;
    });
    const fetcher = vi.fn().mockResolvedValueOnce('v1').mockReturnValueOnce(pending);
    const { result } = renderHook(() => useAutoRefresh(fetcher, { intervalMs: 0 }));
    await flushUpdates();
    expect(result.current.data).toBe('v1');

    let firstRefresh: Promise<void>;
    await act(async () => {
      firstRefresh = result.current.refresh();
      await Promise.resolve();
      await result.current.refresh();
    });
    expect(fetcher).toHaveBeenCalledTimes(2);
    expect(result.current.refreshing).toBe(true);

    await act(async () => {
      resolveRequest('v2');
      await firstRefresh;
    });
    await act(async () => {
      await result.current.refresh();
    });
    expect(fetcher).toHaveBeenCalledTimes(3);
  });

  it('keeps good data after an error and clears it after success', async () => {
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce('v1')
      .mockRejectedValueOnce(new Error('boom'))
      .mockResolvedValueOnce('v2');
    const { result } = renderHook(() => useAutoRefresh(fetcher, { intervalMs: 0 }));
    await flushUpdates();
    expect(result.current.data).toBe('v1');

    await act(async () => {
      await result.current.refresh();
    });
    expect(result.current.data).toBe('v1');
    expect(result.current.error).toBe(true);

    await act(async () => {
      await result.current.refresh();
    });
    expect(result.current.data).toBe('v2');
    expect(result.current.error).toBe(false);
  });

  it('cleans up timers and listeners on unmount', async () => {
    vi.useFakeTimers();
    const fetcher = vi.fn().mockResolvedValue('value');
    const { result, unmount } = renderHook(() =>
      useAutoRefresh(fetcher, { intervalMs: DEFAULT_REFRESH_INTERVAL_MS })
    );
    await flushUpdates();
    expect(result.current.loading).toBe(false);
    unmount();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(DEFAULT_REFRESH_INTERVAL_MS * 2);
      window.dispatchEvent(new Event('focus'));
      document.dispatchEvent(new Event('visibilitychange'));
    });
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
});
