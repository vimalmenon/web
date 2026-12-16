import { Amplify } from 'aws-amplify';
import { fetchAuthSession, getCurrentUser, signInWithRedirect, signOut } from 'aws-amplify/auth';

const config = (() => {
  const userPoolId = import.meta.env.VITE_COGNITO_USER_POOL_ID?.trim();
  const userPoolClientId = import.meta.env.VITE_COGNITO_USER_POOL_CLIENT_ID?.trim();
  const domain = import.meta.env.VITE_COGNITO_DOMAIN?.trim();

  if (!userPoolId || !userPoolClientId || !domain) return null;

  return { userPoolId, userPoolClientId, domain };
})();

export const isCognitoConfigured = config !== null;

export function configureCognito(): void {
  if (!config) return;

  Amplify.configure({
    Auth: {
      Cognito: {
        userPoolId: config.userPoolId,
        userPoolClientId: config.userPoolClientId,
        loginWith: {
          oauth: {
            domain: config.domain,
            scopes: ['openid', 'email', 'profile'],
            redirectSignIn: [window.location.origin],
            redirectSignOut: [window.location.origin],
            responseType: 'code',
          },
        },
      },
    },
  });
}

export async function getCognitoUser() {
  const session = await fetchAuthSession();
  if (!session.tokens?.idToken) return null;

  return getCurrentUser();
}

/**
 * Read the signed-in user's email from the ID token (`email` scope). Returns
 * null when unavailable, so callers can fall back to a non-admin state.
 */
export async function getCognitoEmail(): Promise<string | null> {
  try {
    const session = await fetchAuthSession();
    const payload = session.tokens?.idToken?.payload as Record<string, unknown> | undefined;
    const email = payload?.email;
    return typeof email === 'string' ? email : null;
  } catch {
    return null;
  }
}

export async function getCognitoGroups(): Promise<string[]> {
  try {
    const session = await fetchAuthSession();
    const payload = session.tokens?.idToken?.payload as Record<string, unknown> | undefined;
    const groups = payload?.['cognito:groups'];
    if (Array.isArray(groups))
      return groups.filter((group): group is string => typeof group === 'string');
    if (typeof groups === 'string') return groups.split(/[,\s]+/).filter(Boolean);
    return [];
  } catch {
    return [];
  }
}

export async function signInWithGoogle(): Promise<void> {
  await signInWithRedirect({ provider: 'Google' });
}

export async function signOutFromCognito(): Promise<void> {
  await signOut();
}
