import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from 'react';

import { getAllStorySpecs, getBacklog } from '../lib/helios';
import type { BacklogItem } from '../lib/helios';

export type BacklogFilter = 'all' | 'active' | 'todo' | 'ready' | 'inprogress' | 'blocked' | 'done';
export type BacklogView = 'list' | 'board' | 'grouped';

type DependencyMaps = {
  blockedBy: Map<string, string[]>;
  blocks: Map<string, string[]>;
};

type ProductOwnerDataContextValue = {
  backlog: BacklogItem[];
  setBacklog: Dispatch<SetStateAction<BacklogItem[]>>;
  dependencyMaps: DependencyMaps;
  dates: Map<string, { started_at: string | null; completed_at: string | null }>;
  loadingBacklog: boolean;
  error: boolean;
  setError: Dispatch<SetStateAction<boolean>>;
  expandedId: string | null;
  setExpandedId: Dispatch<SetStateAction<string | null>>;
  backlogFilter: BacklogFilter;
  setBacklogFilter: Dispatch<SetStateAction<BacklogFilter>>;
  priorityFilter: 'all' | number;
  setPriorityFilter: Dispatch<SetStateAction<'all' | number>>;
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
  const [error, setError] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [backlogFilter, setBacklogFilter] = useState<BacklogFilter>('active');
  const [priorityFilter, setPriorityFilter] = useState<'all' | number>('all');
  const [view, setView] = useState<BacklogView>('list');
  const [page, setPage] = useState(0);

  const refreshBacklog = useCallback(async () => {
    setLoadingBacklog(true);
    setError(false);
    try {
      setBacklog(await getBacklog());
    } catch {
      setError(true);
    } finally {
      setLoadingBacklog(false);
    }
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
    } catch {
      // Fail-soft: dependency flags simply don't render.
    }
  }, []);

  useEffect(() => {
    void refreshBacklog();
    void loadDependencies();
  }, [refreshBacklog, loadDependencies]);

  const value = useMemo(
    () => ({
      backlog,
      setBacklog,
      dependencyMaps,
      dates,
      loadingBacklog,
      error,
      setError,
      expandedId,
      setExpandedId,
      backlogFilter,
      setBacklogFilter,
      priorityFilter,
      setPriorityFilter,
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
      dates,
      loadingBacklog,
      error,
      expandedId,
      backlogFilter,
      priorityFilter,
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
