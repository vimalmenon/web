import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { getScopeProfileState, type ScopeAllocations, type ScopeProfile } from './oracle';
import { profileLabel } from './profileLabels';

export const ACTIVE_PROFILE_STORAGE_KEY = 'activeProfile';
export const DEFAULT_PROFILE_NAME = 'admin';

export function readStoredProfile(): string | null {
  try {
    return localStorage.getItem(ACTIVE_PROFILE_STORAGE_KEY)?.trim() || null;
  } catch {
    return null;
  }
}

export function storeProfile(name: string): void {
  const trimmed = name.trim();
  try {
    if (trimmed) localStorage.setItem(ACTIVE_PROFILE_STORAGE_KEY, trimmed);
  } catch {
    // The URL still works when browser storage is unavailable.
  }
}

export type ActiveProfileSource = 'url' | 'localStorage' | 'server' | 'fallback' | 'empty';

export function resolveActiveProfile(
  profiles: ScopeProfile[],
  serverActiveProfile: string,
  urlProfile: string | null,
  storedProfile: string | null
): { profile: string; notice: string | null; source: ActiveProfileSource } {
  const server = profiles.find(({ name }) => name === serverActiveProfile) ?? profiles[0];
  if (!server) return { profile: '', notice: null, source: 'empty' };

  const url = urlProfile?.trim();
  const requested = url || storedProfile?.trim();
  if (!requested) return { profile: server.name, notice: null, source: 'server' };
  if (profiles.some(({ name }) => name === requested)) {
    return { profile: requested, notice: null, source: url ? 'url' : 'localStorage' };
  }
  return {
    profile: server.name,
    notice: `Profile '${profileLabel(requested)}' was not found; using ${profileLabel(server.name, profiles)}.`,
    source: 'fallback',
  };
}

export interface ActiveProfileContextValue {
  profiles: ScopeProfile[];
  activeProfile: string;
  serverActiveProfile: string;
  allocations: ScopeAllocations;
  loading: boolean;
  error: string | null;
  fallbackNotice: string | null;
  setActiveProfile: (name: string) => void;
  reload: () => Promise<void>;
}

const ActiveProfileContext = createContext<ActiveProfileContextValue | null>(null);
const DEFAULT_ALLOCATIONS = { admin: 20, vimalmenon: 30, completeautomate: 50 };
const DEFAULT_CONTEXT: ActiveProfileContextValue = {
  profiles: [],
  activeProfile: DEFAULT_PROFILE_NAME,
  serverActiveProfile: DEFAULT_PROFILE_NAME,
  allocations: DEFAULT_ALLOCATIONS,
  loading: false,
  error: null,
  fallbackNotice: null,
  setActiveProfile: () => {},
  reload: async () => {},
};

export function ActiveProfileProvider({ children }: { children: ReactNode }) {
  const [searchParams] = useSearchParams();
  const { hash, state } = useLocation();
  const navigate = useNavigate();
  const profileParam = searchParams.get('profile');
  const [profiles, setProfiles] = useState<ScopeProfile[]>([]);
  const [serverActiveProfile, setServerActiveProfile] = useState(DEFAULT_PROFILE_NAME);
  const [allocations, setAllocations] = useState<ScopeAllocations>(DEFAULT_ALLOCATIONS);
  const [activeProfile, setActiveProfileState] = useState('');
  const [pendingProfile, setPendingProfile] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [fallbackNotice, setFallbackNotice] = useState<string | null>(null);
  const previousProfile = useRef('');
  const startedRef = useRef(false);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getScopeProfileState();
      setProfiles(data.profiles);
      setServerActiveProfile(
        data.profiles.find(({ name }) => name === data.activeProfile)?.name ??
          data.profiles[0]?.name ??
          data.activeProfile
      );
      setAllocations(data.allocations);
      setFallbackNotice(null);
    } catch {
      setError('Could not load scope profiles.');
      setProfiles([]);
      setServerActiveProfile(DEFAULT_PROFILE_NAME);
      setActiveProfileState(DEFAULT_PROFILE_NAME);
      setFallbackNotice(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;
    void reload();
  }, [reload]);

  const syncProfileParam = useCallback(
    (name: string) => {
      if (profileParam === name) return;
      const next = new URLSearchParams(searchParams);
      next.set('profile', name);
      // A query-only navigation would drop the page's anchor.
      void navigate({ search: next.toString(), hash }, { replace: true, state });
    },
    [profileParam, searchParams, hash, state, navigate]
  );

  useEffect(() => {
    // Router updates can lag behind a selection and its immediate reload.
    if (pendingProfile) {
      if (profileParam === pendingProfile) setPendingProfile(null);
      else syncProfileParam(pendingProfile);
      return;
    }
    if (loading || error) return;
    const result = resolveActiveProfile(
      profiles,
      serverActiveProfile,
      profileParam,
      readStoredProfile()
    );
    if (
      result.notice ||
      result.source === 'empty' ||
      (result.source === 'url' && result.profile !== previousProfile.current)
    ) {
      setFallbackNotice(result.notice);
    }
    previousProfile.current = result.profile;
    setActiveProfileState(result.profile);
    if (result.profile) {
      storeProfile(result.profile);
      syncProfileParam(result.profile);
    }
  }, [
    profiles,
    serverActiveProfile,
    pendingProfile,
    profileParam,
    loading,
    error,
    syncProfileParam,
  ]);

  const setActiveProfile = useCallback(
    (name: string) => {
      const next = name.trim();
      if (!next || (profiles.length > 0 && !profiles.some((profile) => profile.name === next))) {
        return;
      }
      previousProfile.current = next;
      setActiveProfileState(next);
      setPendingProfile(next);
      setFallbackNotice(null);
      storeProfile(next);
    },
    [profiles]
  );

  const profileLoading =
    loading || (profiles.length > 0 && !profiles.some(({ name }) => name === activeProfile));
  const value = useMemo(
    () => ({
      profiles,
      activeProfile,
      serverActiveProfile,
      allocations,
      loading: profileLoading,
      error,
      fallbackNotice,
      setActiveProfile,
      reload,
    }),
    [
      profiles,
      activeProfile,
      serverActiveProfile,
      allocations,
      profileLoading,
      error,
      fallbackNotice,
      setActiveProfile,
      reload,
    ]
  );

  return <ActiveProfileContext.Provider value={value}>{children}</ActiveProfileContext.Provider>;
}

export function useOptionalActiveProfile(): ActiveProfileContextValue | null {
  return useContext(ActiveProfileContext);
}

export function useActiveProfile(): ActiveProfileContextValue {
  return useOptionalActiveProfile() ?? DEFAULT_CONTEXT;
}
