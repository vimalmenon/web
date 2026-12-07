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

export async function signInWithGoogle(): Promise<void> {
  await signInWithRedirect({ provider: 'Google' });
}

export async function signOutFromCognito(): Promise<void> {
  await signOut();
}
