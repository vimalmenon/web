import '@testing-library/jest-dom/vitest';
import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useIsMobile } from './useIsMobile';

function Probe() {
  const isMobile = useIsMobile();
  return <output aria-label="is-mobile">{String(isMobile)}</output>;
}

describe('useIsMobile', () => {
  const originalMatchMedia = window.matchMedia;

  afterEach(() => {
    cleanup();
    window.matchMedia = originalMatchMedia;
  });

  it('reads the current media query result', () => {
    window.matchMedia = vi.fn().mockReturnValue({
      matches: true,
      media: '(max-width: 639px)',
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }) as unknown as typeof window.matchMedia;

    render(<Probe />);
    expect(screen.getByLabelText('is-mobile')).toHaveTextContent('true');
  });

  it('updates when the media query changes and cleans up the listener', () => {
    const listeners: ((event: MediaQueryListEvent) => void)[] = [];
    const removeEventListener = vi.fn();
    window.matchMedia = vi.fn().mockReturnValue({
      matches: false,
      media: '(max-width: 639px)',
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: (_type: string, listener: (event: MediaQueryListEvent) => void) => {
        listeners.push(listener);
      },
      removeEventListener,
      dispatchEvent: vi.fn(),
    }) as unknown as typeof window.matchMedia;

    const { unmount } = render(<Probe />);
    expect(screen.getByLabelText('is-mobile')).toHaveTextContent('false');
    act(() => {
      listeners.forEach((listener) => listener({ matches: true } as MediaQueryListEvent));
    });
    expect(screen.getByLabelText('is-mobile')).toHaveTextContent('true');

    unmount();
    expect(removeEventListener).toHaveBeenCalledWith('change', expect.any(Function));
  });
});
