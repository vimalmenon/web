import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { trackEvent } from '../lib/telemetry';
import { useNetworkStatus } from './useNetworkStatus';

vi.mock('../lib/telemetry', () => ({
  trackEvent: vi.fn(),
}));

describe('useNetworkStatus', () => {
  let onlineSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    onlineSpy = vi.spyOn(navigator, 'onLine', 'get');
    vi.clearAllMocks();
  });

  afterEach(cleanup);
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('returns initial online status', () => {
    onlineSpy.mockReturnValue(true);

    const { result } = renderHook(() => useNetworkStatus());

    expect(result.current).toBe(true);
  });

  it('emits offline_detected on transition to offline', () => {
    onlineSpy.mockReturnValue(true);
    const { result } = renderHook(() => useNetworkStatus());

    act(() => {
      onlineSpy.mockReturnValue(false);
      window.dispatchEvent(new Event('offline'));
    });

    expect(trackEvent).toHaveBeenCalledWith('offline_detected');
    expect(result.current).toBe(false);
  });

  it('emits online_restored on transition back online', () => {
    onlineSpy.mockReturnValue(true);
    const { result } = renderHook(() => useNetworkStatus());

    act(() => {
      onlineSpy.mockReturnValue(false);
      window.dispatchEvent(new Event('offline'));
      onlineSpy.mockReturnValue(true);
      window.dispatchEvent(new Event('online'));
    });

    expect(trackEvent).toHaveBeenNthCalledWith(1, 'offline_detected');
    expect(trackEvent).toHaveBeenNthCalledWith(2, 'online_restored');
    expect(result.current).toBe(true);
  });

  it('does not emit telemetry on initial mount', () => {
    onlineSpy.mockReturnValue(true);

    renderHook(() => useNetworkStatus());

    expect(trackEvent).not.toHaveBeenCalled();
  });
});
