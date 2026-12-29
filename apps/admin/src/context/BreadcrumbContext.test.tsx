import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import {
  BreadcrumbProvider,
  breadcrumbReducer,
  initialBreadcrumbState,
  useBreadcrumbTrail,
  useBreadcrumbs,
  type BreadcrumbSegment,
} from './BreadcrumbContext';

afterEach(cleanup);

const trail: BreadcrumbSegment[] = [
  { label: 'Home', to: '/' },
  { label: 'Epics', to: '/work/epics' },
  { label: 'COM-1' },
];

function wrapper({ children }: { children: React.ReactNode }) {
  return <BreadcrumbProvider>{children}</BreadcrumbProvider>;
}

describe('breadcrumbReducer', () => {
  it('SET_TRAIL replaces the trail', () => {
    const next = breadcrumbReducer(initialBreadcrumbState, { type: 'SET_TRAIL', trail });
    expect(next.trail).toEqual(trail);
  });

  it('PUSH appends a segment without mutating the previous state', () => {
    const start = { trail: trail.slice(0, 2) };
    const next = breadcrumbReducer(start, {
      type: 'PUSH',
      segment: { label: 'Current' },
    });
    expect(next.trail).toEqual([...trail.slice(0, 2), { label: 'Current' }]);
    expect(start.trail).toHaveLength(2);
  });

  it('POP removes the last segment', () => {
    const next = breadcrumbReducer({ trail }, { type: 'POP' });
    expect(next.trail).toEqual(trail.slice(0, 2));
    expect(breadcrumbReducer({ trail: [] }, { type: 'POP' }).trail).toEqual([]);
  });

  it('RESET returns the empty initial state', () => {
    const next = breadcrumbReducer({ trail }, { type: 'RESET' });
    expect(next).toEqual(initialBreadcrumbState);
    expect(next.trail).toEqual([]);
  });
});

describe('BreadcrumbProvider and useBreadcrumbs', () => {
  it('falls back to the default trail when no page trail is set', () => {
    const { result } = renderHook(() => useBreadcrumbs(), { wrapper });
    expect(result.current.trail).toEqual([{ label: 'Home', to: '/' }]);
    expect(result.current.current).toEqual({ label: 'Home', to: '/' });
    expect(result.current.hasTrail).toBe(false);
  });

  it('supports a custom fallback trail', () => {
    const fallbackTrail: BreadcrumbSegment[] = [
      { label: 'Work', to: '/work/epics' },
      { label: 'Epics', to: '/work/epics' },
    ];
    const customWrapper = ({ children }: { children: React.ReactNode }) => (
      <BreadcrumbProvider fallbackTrail={fallbackTrail}>{children}</BreadcrumbProvider>
    );
    const { result } = renderHook(() => useBreadcrumbs(), { wrapper: customWrapper });
    expect(result.current.trail).toEqual(fallbackTrail);
    expect(result.current.current).toEqual(fallbackTrail[1]);
    expect(result.current.hasTrail).toBe(false);
  });

  it('exposes setTrail, push, pop and reset actions with current page derived from last segment', () => {
    const { result } = renderHook(() => useBreadcrumbs(), { wrapper });

    act(() => result.current.setTrail(trail));
    expect(result.current.hasTrail).toBe(true);
    expect(result.current.trail).toEqual(trail);
    expect(result.current.current).toEqual({ label: 'COM-1' });

    act(() => result.current.push({ label: 'Child story', to: '/child' }));
    expect(result.current.trail).toHaveLength(4);
    expect(result.current.current).toEqual({ label: 'Child story', to: '/child' });

    act(() => result.current.pop());
    expect(result.current.current).toEqual({ label: 'COM-1' });

    act(() => result.current.reset());
    expect(result.current.hasTrail).toBe(false);
    expect(result.current.trail).toEqual([{ label: 'Home', to: '/' }]);
  });

  it('resets stale trail on browser popstate (history aware)', () => {
    const { result } = renderHook(() => useBreadcrumbs(), { wrapper });
    act(() => result.current.setTrail(trail));
    expect(result.current.hasTrail).toBe(true);

    act(() => {
      window.dispatchEvent(new PopStateEvent('popstate'));
    });

    expect(result.current.hasTrail).toBe(false);
    expect(result.current.trail).toEqual([{ label: 'Home', to: '/' }]);
  });

  it('returns a safe no-op context when used outside a provider', () => {
    const { result } = renderHook(() => useBreadcrumbs());
    expect(result.current.trail).toEqual([]);
    expect(result.current.current).toBeNull();
    expect(() => result.current.setTrail(trail)).not.toThrow();
  });
});

describe('useBreadcrumbTrail', () => {
  it('sets the trail on mount, updates it, and resets on unmount', () => {
    const initialTrail: BreadcrumbSegment[] = [
      { label: 'Epics', to: '/work/epics' },
      { label: 'COM-1' },
    ];
    const updatedTrail: BreadcrumbSegment[] = [
      { label: 'Epics', to: '/work/epics' },
      { label: 'COM-2' },
    ];

    const { result, rerender, unmount } = renderHook(
      ({ value }: { value: BreadcrumbSegment[] }) => {
        useBreadcrumbTrail(value);
        return useBreadcrumbs();
      },
      { wrapper, initialProps: { value: initialTrail } }
    );

    expect(result.current.hasTrail).toBe(true);
    expect(result.current.trail).toEqual(initialTrail);

    rerender({ value: updatedTrail });
    expect(result.current.trail).toEqual(updatedTrail);

    unmount();
    // A fresh consumer sees the fallback after the previous page unmounted.
    const { result: after } = renderHook(() => useBreadcrumbs(), { wrapper });
    expect(after.current.trail).toEqual([{ label: 'Home', to: '/' }]);
  });

  it('does not throw outside a provider', () => {
    const { unmount } = renderHook(() => useBreadcrumbTrail([{ label: 'No provider' }]));
    expect(unmount).toBeTypeOf('function');
  });
});
