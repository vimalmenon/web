'use client';

import { createContext, useContext } from 'react';

/* ------------------------------------------------------------------ */
/*  Types                                                             */
/* ------------------------------------------------------------------ */

export interface IAuthUser {
  sub: string;
  email?: string;
  username?: string;
}

export interface IAuthContext {
  /** Currently signed-in user, or null */
  user: IAuthUser | null;
  /** True while checking persisted session on first load */
  loading: boolean;
  /** True if Cognito is configured at all */
  configured: boolean;
  /** Cognito ID token — sent as Bearer to the API */
  idToken: string | null;
  /** Start the Hosted UI sign-in flow */
  signIn: () => void;
  /** Sign out and redirect */
  signOut: () => void;
}

/* ------------------------------------------------------------------ */
/*  Fallback context                                                  */
/* ------------------------------------------------------------------ */

export class AuthContextActionError extends Error {
  constructor(
    readonly action: string,
    message = `AuthContext.${action} was called outside an AuthContext provider. Wrap the tree in <AuthContext> to enable authentication actions.`
  ) {
    super(message);
    this.name = 'AuthContextActionError';
  }
}

function unavailable(action: 'signIn' | 'signOut'): never {
  const error = new AuthContextActionError(action);
  console.warn(error.message);
  throw error;
}

export const authContextFallback: IAuthContext = {
  configured: false,
  idToken: null,
  loading: false,
  signIn: () => unavailable('signIn'),
  signOut: () => unavailable('signOut'),
  user: null,
};

export const AuthContextProvider = createContext<IAuthContext>(authContextFallback);

export const useAuthContext = (): IAuthContext => useContext<IAuthContext>(AuthContextProvider);
