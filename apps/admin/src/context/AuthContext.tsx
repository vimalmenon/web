import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Hub } from 'aws-amplify/utils';
import type { ReactNode } from 'react';
import {
  getCognitoUser,
  getCognitoEmail,
  getCognitoGroups,
  isCognitoConfigured,
  signInWithGoogle as startGoogleSignIn,
  signOutFromCognito,
} from '../auth/cognito';
import { ADMIN_EMAILS } from '../constants';
import { isMockMode } from '../lib/apiMode';
import { trackActivity } from '../lib/telemetry';

type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated' | 'unconfigured' | 'error';

interface AuthContextValue {
  status: AuthStatus;
  isAdmin: boolean;
  groups: string[];
  error: string | null;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  retry: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Cognito authentication failed.';
}

export function AuthProvider({ children }: Readonly<{ children: ReactNode }>) {
  const [status, setStatus] = useState<AuthStatus>(
    isMockMode() ? 'authenticated' : isCognitoConfigured ? 'loading' : 'unconfigured'
  );
  const [isAdmin, setIsAdmin] = useState(isMockMode());
  const [groups, setGroups] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  const refreshSession = useCallback(async () => {
    if (isMockMode()) {
      setStatus('authenticated');
      setIsAdmin(true);
      setGroups([]);
      setError(null);
      return;
    }

    if (!isCognitoConfigured) {
      setStatus('unconfigured');
      setIsAdmin(false);
      setGroups([]);
      return;
    }

    setStatus('loading');
    setError(null);

    try {
      const user = await getCognitoUser();
      if (user) {
        const email = await getCognitoEmail();
        setGroups(await getCognitoGroups());
        setIsAdmin(!!email && ADMIN_EMAILS.includes(email.toLowerCase()));
        setStatus('authenticated');
      } else {
        setIsAdmin(false);
        setGroups([]);
        setStatus('unauthenticated');
      }
    } catch (cause) {
      setStatus('error');
      setGroups([]);
      setError(getErrorMessage(cause));
    }
  }, []);

  useEffect(() => {
    if (!isCognitoConfigured) return;

    const stopListening = Hub.listen('auth', ({ payload }) => {
      if (payload.event === 'signedIn') {
        void refreshSession();
        void trackActivity('auth_login', { outcome: 'success' });
      } else if (payload.event === 'tokenRefresh') {
        void refreshSession();
      } else if (payload.event === 'signedOut') {
        setStatus('unauthenticated');
        setIsAdmin(false);
        setGroups([]);
        setError(null);
      } else if (payload.event === 'signInWithRedirect_failure') {
        setStatus('unauthenticated');
        setError('Google sign-in failed. Please try again.');
        void trackActivity('auth_login', { outcome: 'failure' });
      } else if (payload.event === 'tokenRefresh_failure') {
        setStatus('error');
        setError('Your Cognito session could not be refreshed. Please sign in again.');
      }
    });

    void refreshSession();
    return stopListening;
  }, [refreshSession]);

  const signInWithGoogle = useCallback(async () => {
    setError(null);
    try {
      await startGoogleSignIn();
    } catch (cause) {
      setError(getErrorMessage(cause));
    }
  }, []);

  const signOut = useCallback(async () => {
    setError(null);
    try {
      await trackActivity('auth_logout', { outcome: 'success' });
      await signOutFromCognito();
      setStatus('unauthenticated');
      setIsAdmin(false);
      setGroups([]);
    } catch (cause) {
      setError(getErrorMessage(cause));
    }
  }, []);

  const value = useMemo(
    () => ({ status, isAdmin, groups, error, signInWithGoogle, signOut, retry: refreshSession }),
    [status, isAdmin, groups, error, signInWithGoogle, signOut, refreshSession]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
