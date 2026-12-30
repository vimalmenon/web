/**
 * @vitest-environment jsdom
 */
import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useServiceWorkerUpdate } from './useServiceWorkerUpdate';

describe('useServiceWorkerUpdate', () => {
  beforeEach(() => {
    vi.stubEnv('PROD', true);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('returns updateAvailable false by default', () => {
    Object.defineProperty(window, 'isSecureContext', { value: true, configurable: true });
    const registerMock = vi.fn().mockResolvedValue({ addEventListener: vi.fn() });
    Object.defineProperty(navigator, 'serviceWorker', {
      value: { register: registerMock },
      configurable: true,
    });

    const { result } = renderHook(() => useServiceWorkerUpdate());
    expect(result.current.updateAvailable).toBe(false);
  });

  it('sets updateAvailable true when registration.waiting exists', async () => {
    Object.defineProperty(window, 'isSecureContext', { value: true, configurable: true });
    const addEventListener = vi.fn();
    const registration = { waiting: {}, addEventListener };
    const registerMock = vi.fn().mockResolvedValue(registration);
    Object.defineProperty(navigator, 'serviceWorker', {
      value: { register: registerMock, controller: {} },
      configurable: true,
    });

    const { result } = renderHook(() => useServiceWorkerUpdate());

    // Wait for the promise to resolve
    await act(async () => {
      await Promise.resolve();
    });

    expect(result.current.updateAvailable).toBe(true);
  });

  it('dismiss clears updateAvailable', async () => {
    Object.defineProperty(window, 'isSecureContext', { value: true, configurable: true });
    const addEventListener = vi.fn();
    const registration = { waiting: {}, addEventListener };
    const registerMock = vi.fn().mockResolvedValue(registration);
    Object.defineProperty(navigator, 'serviceWorker', {
      value: { register: registerMock, controller: {} },
      configurable: true,
    });

    const { result } = renderHook(() => useServiceWorkerUpdate());

    await act(async () => {
      await Promise.resolve();
    });

    expect(result.current.updateAvailable).toBe(true);

    act(() => result.current.dismiss());
    expect(result.current.updateAvailable).toBe(false);
  });

  it('reload calls window.location.reload', () => {
    const reloadMock = vi.fn();
    Object.defineProperty(window, 'location', {
      value: { reload: reloadMock },
      configurable: true,
    });
    Object.defineProperty(navigator, 'serviceWorker', {
      value: undefined,
      configurable: true,
    });

    const { result } = renderHook(() => useServiceWorkerUpdate());
    act(() => result.current.reload());
    expect(reloadMock).toHaveBeenCalledTimes(1);
  });

  it('does not register service worker when not in secure context', () => {
    Object.defineProperty(window, 'isSecureContext', { value: false, configurable: true });
    Object.defineProperty(window.location, 'protocol', { value: 'http:', configurable: true });
    const registerMock = vi.fn();
    Object.defineProperty(navigator, 'serviceWorker', {
      value: { register: registerMock },
      configurable: true,
    });

    renderHook(() => useServiceWorkerUpdate());
    expect(registerMock).not.toHaveBeenCalled();
  });
});
