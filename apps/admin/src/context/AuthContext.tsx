import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Hub } from 'aws-amplify/utils';
import type { ReactNode } from 'react';
import {
  getCognitoUser,
  isCognitoConfigured,
  signInWithGoogle as startGoogleSignIn,
  signOutFromCognito,
} from '../auth/cognito';

type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated' | 'unconfigured' | 'error';

interface AuthContextValue {
  status: AuthStatus;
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
    isCognitoConfigured ? 'loading' : 'unconfigured'
  );
  const [error, setError] = useState<string | null>(null);

  const refreshSession = useCallback(async () => {
    if (!isCognitoConfigured) {
      setStatus('unconfigured');
      return;
    }

    setStatus('loading');
    setError(null);

    try {
      const user = await getCognitoUser();
      setStatus(user ? 'authenticated' : 'unauthenticated');
    } catch (cause) {
      setStatus('error');
      setError(getErrorMessage(cause));
    }
  }, []);

  useEffect(() => {
    if (!isCognitoConfigured) return;

    const stopListening = Hub.listen('auth', ({ payload }) => {
      if (payload.event === 'signedIn' || payload.event === 'tokenRefresh') {
        void refreshSession();
      } else if (payload.event === 'signedOut') {
        setStatus('unauthenticated');
        setError(null);
      } else if (payload.event === 'signInWithRedirect_failure') {
        setStatus('unauthenticated');
        setError('Google sign-in failed. Please try again.');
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
      await signOutFromCognito();
      setStatus('unauthenticated');
    } catch (cause) {
      setError(getErrorMessage(cause));
    }
  }, []);

  const value = useMemo(
    () => ({ status, error, signInWithGoogle, signOut, retry: refreshSession }),
    [status, error, signInWithGoogle, signOut, refreshSession]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
