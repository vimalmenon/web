import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useSyncExternalStore,
  type ReactNode,
} from 'react';

export interface BreadcrumbSegment {
  label: string;
  to?: string;
}

export interface BreadcrumbState {
  trail: BreadcrumbSegment[];
}

export type BreadcrumbAction =
  | { type: 'SET_TRAIL'; trail: BreadcrumbSegment[] }
  | { type: 'PUSH'; segment: BreadcrumbSegment }
  | { type: 'POP' }
  | { type: 'RESET' };

export const DEFAULT_BREADCRUMB_TRAIL: BreadcrumbSegment[] = [{ label: 'Home', to: '/' }];

export const initialBreadcrumbState: BreadcrumbState = { trail: [] };

export function breadcrumbReducer(
  state: BreadcrumbState,
  action: BreadcrumbAction
): BreadcrumbState {
  switch (action.type) {
    case 'SET_TRAIL':
      return { trail: [...action.trail] };
    case 'PUSH':
      return { trail: [...state.trail, action.segment] };
    case 'POP':
      return { trail: state.trail.slice(0, -1) };
    case 'RESET':
      return initialBreadcrumbState;
    default:
      return state;
  }
}

export interface BreadcrumbContextValue {
  /** Resolved trail: explicit page trail when set, otherwise fallback trail. */
  trail: BreadcrumbSegment[];
  /** Whether a page has explicitly set a trail. */
  hasTrail: boolean;
  /** Current page derived from the last trail segment. */
  current: BreadcrumbSegment | null;
  setTrail: (trail: BreadcrumbSegment[]) => void;
  push: (segment: BreadcrumbSegment) => void;
  pop: () => void;
  reset: () => void;
}

const noop = () => undefined;

const defaultContextValue: BreadcrumbContextValue = {
  trail: [],
  hasTrail: false,
  current: null,
  setTrail: noop,
  push: noop,
  pop: noop,
  reset: noop,
};

const BreadcrumbContext = createContext<BreadcrumbContextValue | null>(null);

function getHistorySnapshot(): string {
  if (typeof window === 'undefined') return '';
  return `${window.location.pathname}${window.location.search}${window.location.hash}`;
}

function getServerHistorySnapshot(): string {
  return '';
}

export function BreadcrumbProvider({
  children,
  fallbackTrail = DEFAULT_BREADCRUMB_TRAIL,
}: {
  children: ReactNode;
  fallbackTrail?: BreadcrumbSegment[];
}) {
  const [state, dispatch] = useReducer(breadcrumbReducer, initialBreadcrumbState);

  const setTrail = useCallback((trail: BreadcrumbSegment[]) => {
    dispatch({ type: 'SET_TRAIL', trail });
  }, []);
  const push = useCallback((segment: BreadcrumbSegment) => {
    dispatch({ type: 'PUSH', segment });
  }, []);
  const pop = useCallback(() => {
    dispatch({ type: 'POP' });
  }, []);
  const reset = useCallback(() => {
    dispatch({ type: 'RESET' });
  }, []);

  // History-aware: browser back/forward emits popstate. Clear the stale page
  // trail via history API subscription so the newly active route renders its
  // own trail or the fallback. useSyncExternalStore keeps the subscription
  // aligned with the current history entry.
  useSyncExternalStore(
    useCallback((notify: () => void) => {
      if (typeof window === 'undefined') return () => undefined;
      const handlePopState = () => {
        dispatch({ type: 'RESET' });
        notify();
      };
      window.addEventListener('popstate', handlePopState);
      return () => window.removeEventListener('popstate', handlePopState);
    }, []),
    getHistorySnapshot,
    getServerHistorySnapshot
  );

  const value = useMemo<BreadcrumbContextValue>(() => {
    const trail = state.trail.length > 0 ? state.trail : fallbackTrail;
    return {
      trail,
      hasTrail: state.trail.length > 0,
      current: trail.length > 0 ? trail[trail.length - 1] : null,
      setTrail,
      push,
      pop,
      reset,
    };
  }, [state.trail, fallbackTrail, setTrail, push, pop, reset]);

  return <BreadcrumbContext.Provider value={value}>{children}</BreadcrumbContext.Provider>;
}

export function useBreadcrumbs(): BreadcrumbContextValue {
  const context = useContext(BreadcrumbContext);
  return context ?? defaultContextValue;
}

/**
 * Declare the current page's breadcrumb trail from a page component.
 * No markup is rendered per page: the single <Breadcrumbs /> renderer in
 * AppShell consumes the shared context. Reset on unmount so stale trails
 * never leak to the next route.
 */
export function useBreadcrumbTrail(trail: BreadcrumbSegment[]) {
  const { setTrail, reset } = useBreadcrumbs();
  const trailKey = JSON.stringify(trail);

  useEffect(() => {
    setTrail(trail);
    // trailKey captures the serialized segments so repeated renders with an
    // equivalent array do not re-dispatch.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trailKey, setTrail]);

  useEffect(() => reset, [reset]);
}
