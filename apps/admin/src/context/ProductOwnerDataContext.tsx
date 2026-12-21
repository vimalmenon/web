import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from 'react';

import { getAllStorySpecs, getBacklog } from '../lib/helios';
import type { BacklogItem } from '../lib/helios';
import { DONE_STATES, STORY_STATE, type BacklogFilter } from '../lib/po';

export type { BacklogFilter };

export function matchesBacklogFilter(
  item: Pick<BacklogItem, 'state'>,
  filter: BacklogFilter
): boolean {
  const done = DONE_STATES.has(item.state ?? '');
  if (filter === 'active') return !done;
  if (filter === 'todo') return item.state === STORY_STATE.TODO;
  if (filter === 'grooming') return item.state === STORY_STATE.GROOMING;
  if (filter === 'ready') return item.state === STORY_STATE.READY;
  if (filter === 'inprogress') return item.state === STORY_STATE.IN_PROGRESS;
  if (filter === 'inreview') return item.state === STORY_STATE.IN_REVIEW;
  if (filter === 'blocked') return item.state === STORY_STATE.BLOCKED;
  if (filter === 'done') return done;
  return true;
}

export function filterBacklog(backlog: BacklogItem[], filter: BacklogFilter): BacklogItem[] {
  return backlog.filter((item) => matchesBacklogFilter(item, filter));
}

export type BacklogView = 'list' | 'board' | 'grouped' | 'readiness' | 'epics';

type DependencyMaps = {
  blockedBy: Map<string, string[]>;
  blocks: Map<string, string[]>;
};

type ProductOwnerDataContextValue = {
  backlog: BacklogItem[];
  setBacklog: Dispatch<SetStateAction<BacklogItem[]>>;
  dependencyMaps: DependencyMaps;
  dependenciesLoaded?: boolean;
  dates: Map<string, { started_at: string | null; completed_at: string | null }>;
  loadingBacklog: boolean;
  backlogLoadError: boolean;
  error: boolean;
  setError: Dispatch<SetStateAction<boolean>>;
  expandedId: string | null;
  setExpandedId: Dispatch<SetStateAction<string | null>>;
  backlogFilter: BacklogFilter;
  setBacklogFilter: Dispatch<SetStateAction<BacklogFilter>>;
  priorityFilter: 'all' | number;
  setPriorityFilter: Dispatch<SetStateAction<'all' | number>>;
  profileFilter: string;
  setProfileFilter: Dispatch<SetStateAction<string>>;
  view: BacklogView;
  setView: Dispatch<SetStateAction<BacklogView>>;
  page: number;
  setPage: Dispatch<SetStateAction<number>>;
  refreshBacklog: () => Promise<void>;
  loadDependencies: () => Promise<void>;
};

const ProductOwnerDataContext = createContext<ProductOwnerDataContextValue | null>(null);

export function ProductOwnerDataProvider({ children }: Readonly<{ children: ReactNode }>) {
  const [backlog, setBacklog] = useState<BacklogItem[]>([]);
  const [dependencyMaps, setDependencyMaps] = useState<DependencyMaps>({
    blockedBy: new Map(),
    blocks: new Map(),
  });
  const [dependenciesLoaded, setDependenciesLoaded] = useState(false);
  const dates = useMemo(() => {
    const map = new Map<string, { started_at: string | null; completed_at: string | null }>();
    for (const item of backlog) {
      map.set(item.identifier, {
        started_at: item.started_at ?? null,
        completed_at: item.completed_at ?? null,
      });
    }
    return map;
  }, [backlog]);
  const [loadingBacklog, setLoadingBacklog] = useState(false);
  const [backlogLoadError, setBacklogLoadError] = useState(false);
  const [error, setError] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [backlogFilter, setBacklogFilter] = useState<BacklogFilter>('active');
  const [priorityFilter, setPriorityFilter] = useState<'all' | number>('all');
  const [profileFilter, setProfileFilter] = useState<string>('all');
  const [view, setView] = useState<BacklogView>('list');
  const [page, setPage] = useState(0);
  const backlogRequest = useRef<Promise<void> | null>(null);

  const refreshBacklog = useCallback(() => {
    setLoadingBacklog(true);
    const request = (backlogRequest.current ?? Promise.resolve()).then(async () => {
      setError(false);
      setBacklogLoadError(false);
      try {
        setBacklog(await getBacklog());
      } catch {
        setError(true);
        setBacklogLoadError(true);
      } finally {
        if (backlogRequest.current === request) setLoadingBacklog(false);
      }
    });
    backlogRequest.current = request;
    void request.finally(() => {
      if (backlogRequest.current === request) backlogRequest.current = null;
    });
    return request;
  }, []);

  const loadDependencies = useCallback(async () => {
    try {
      const specs = await getAllStorySpecs();
      const blockedBy = new Map<string, string[]>();
      const blocks = new Map<string, string[]>();
      for (const spec of specs) {
        const deps = spec.blocked_by ?? [];
        if (deps.length === 0) continue;
        blockedBy.set(spec.identifier, deps);
        for (const blocker of deps) {
          blocks.set(blocker, [...(blocks.get(blocker) ?? []), spec.identifier]);
        }
      }
      setDependencyMaps({ blockedBy, blocks });
      setDependenciesLoaded(true);
    } catch {
      // Fail-soft: dependency flags simply don't render.
    }
  }, []);

  useEffect(() => {
    if (!backlogRequest.current) void refreshBacklog();
    void loadDependencies();
  }, [refreshBacklog, loadDependencies]);

  const value = useMemo(
    () => ({
      backlog,
      setBacklog,
      dependencyMaps,
      dependenciesLoaded,
      dates,
      loadingBacklog,
      backlogLoadError,
      error,
      setError,
      expandedId,
      setExpandedId,
      backlogFilter,
      setBacklogFilter,
      priorityFilter,
      setPriorityFilter,
      profileFilter,
      setProfileFilter,
      view,
      setView,
      page,
      setPage,
      refreshBacklog,
      loadDependencies,
    }),
    [
      backlog,
      dependencyMaps,
      dependenciesLoaded,
      dates,
      loadingBacklog,
      backlogLoadError,
      error,
      expandedId,
      backlogFilter,
      priorityFilter,
      profileFilter,
      view,
      page,
      refreshBacklog,
      loadDependencies,
    ]
  );

  return (
    <ProductOwnerDataContext.Provider value={value}>{children}</ProductOwnerDataContext.Provider>
  );
}

export function useProductOwnerData() {
  const context = useContext(ProductOwnerDataContext);
  if (!context) {
    throw new Error('useProductOwnerData must be used within ProductOwnerDataProvider');
  }
  return context;
}
