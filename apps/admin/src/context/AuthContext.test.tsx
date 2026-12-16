import { act, cleanup, render, screen } from '@testing-library/react';
import { Hub } from 'aws-amplify/utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider, useAuth } from './AuthContext';

vi.mock('aws-amplify/utils', () => ({
  Hub: { listen: vi.fn().mockReturnValue(() => {}) },
}));

vi.mock('../auth/cognito', () => ({
  getCognitoUser: vi.fn(),
  getCognitoEmail: vi.fn(),
  getCognitoGroups: vi.fn().mockResolvedValue([]),
  isCognitoConfigured: true,
  signInWithGoogle: vi.fn(),
  signOutFromCognito: vi.fn(),
}));

vi.mock('../lib/telemetry', () => ({
  trackActivity: vi.fn(),
}));

vi.mock('../lib/apiMode', () => ({
  isMockMode: () => false,
}));

import {
  getCognitoEmail,
  getCognitoGroups,
  getCognitoUser,
  signInWithGoogle,
} from '../auth/cognito';
import { trackActivity } from '../lib/telemetry';

function AuthConsumer() {
  const {
    signOut,
    signInWithGoogle: startGoogleSignIn,
    status,
    isAdmin,
    groups,
    error,
  } = useAuth();

  return (
    <>
      <span>ready</span>
      <span>{status}</span>
      <span>{String(isAdmin)}</span>
      <span>{groups.join(',')}</span>
      {error && <span>{error}</span>}
      <button type="button" onClick={() => void signOut()}>
        Sign out
      </button>
      <button type="button" onClick={() => void startGoogleSignIn()}>
        Google sign in
      </button>
    </>
  );
}

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(cleanup);

describe('AuthProvider activity events', () => {
  it('tracks a successful login on a signedIn Hub event', async () => {
    render(
      <AuthProvider>
        <AuthConsumer />
      </AuthProvider>
    );

    expect(await screen.findByText('ready')).toBeTruthy();

    const listener = vi.mocked(Hub.listen).mock.calls[0][1];
    await act(async () => {
      listener({ channel: 'auth', payload: { event: 'signedIn' } });
    });

    expect(vi.mocked(trackActivity)).toHaveBeenCalledWith('auth_login', { outcome: 'success' });
  });

  it('tracks a failed login on a signInWithRedirect_failure Hub event', async () => {
    render(
      <AuthProvider>
        <AuthConsumer />
      </AuthProvider>
    );

    expect(await screen.findByText('ready')).toBeTruthy();

    const listener = vi.mocked(Hub.listen).mock.calls[0][1];
    await act(async () => {
      listener({ channel: 'auth', payload: { event: 'signInWithRedirect_failure' } });
    });

    expect(vi.mocked(trackActivity)).toHaveBeenCalledWith('auth_login', { outcome: 'failure' });
  });

  it('tracks a successful logout before signing out', async () => {
    render(
      <AuthProvider>
        <AuthConsumer />
      </AuthProvider>
    );

    expect(await screen.findByText('ready')).toBeTruthy();

    await act(async () => {
      screen.getByRole('button', { name: 'Sign out' }).click();
    });

    expect(vi.mocked(trackActivity)).toHaveBeenCalledWith('auth_logout', { outcome: 'success' });
  });

  it('does not track activity for a signedOut Hub event', async () => {
    render(
      <AuthProvider>
        <AuthConsumer />
      </AuthProvider>
    );

    expect(await screen.findByText('ready')).toBeTruthy();

    const listener = vi.mocked(Hub.listen).mock.calls[0][1];
    await act(async () => {
      listener({ channel: 'auth', payload: { event: 'signedOut' } });
    });

    expect(vi.mocked(trackActivity)).not.toHaveBeenCalled();
  });

  it('does not track activity for a tokenRefresh Hub event', async () => {
    render(
      <AuthProvider>
        <AuthConsumer />
      </AuthProvider>
    );

    expect(await screen.findByText('ready')).toBeTruthy();

    const listener = vi.mocked(Hub.listen).mock.calls[0][1];
    await act(async () => {
      listener({ channel: 'auth', payload: { event: 'tokenRefresh' } });
    });

    expect(vi.mocked(trackActivity)).not.toHaveBeenCalled();
  });

  it('shows an error for a tokenRefresh_failure Hub event', async () => {
    render(
      <AuthProvider>
        <AuthConsumer />
      </AuthProvider>
    );

    expect(await screen.findByText('ready')).toBeTruthy();

    const listener = vi.mocked(Hub.listen).mock.calls[0][1];
    await act(async () => {
      listener({ channel: 'auth', payload: { event: 'tokenRefresh_failure' } });
    });

    expect(await screen.findByText(/could not be refreshed/i)).toBeTruthy();
  });

  it('authenticates an admin user during refreshSession', async () => {
    vi.mocked(getCognitoUser).mockResolvedValue({ userId: 'u1', username: 'vimal' });
    vi.mocked(getCognitoEmail).mockResolvedValue('vimal.webs@gmail.com');
    vi.mocked(getCognitoGroups).mockResolvedValue(['QA']);

    render(
      <AuthProvider>
        <AuthConsumer />
      </AuthProvider>
    );

    expect(await screen.findByText('authenticated')).toBeTruthy();
    expect(await screen.findByText('true')).toBeTruthy();
    expect(await screen.findByText('QA')).toBeTruthy();
  });

  it('starts Google sign-in successfully', async () => {
    vi.mocked(signInWithGoogle).mockResolvedValue(undefined);

    render(
      <AuthProvider>
        <AuthConsumer />
      </AuthProvider>
    );

    await act(async () => {
      screen.getByRole('button', { name: 'Google sign in' }).click();
    });

    expect(vi.mocked(signInWithGoogle)).toHaveBeenCalled();
  });

  it('shows the Google sign-in error when sign-in fails', async () => {
    vi.mocked(signInWithGoogle).mockRejectedValue(new Error('boom'));

    render(
      <AuthProvider>
        <AuthConsumer />
      </AuthProvider>
    );

    await act(async () => {
      screen.getByRole('button', { name: 'Google sign in' }).click();
    });

    expect(await screen.findByText('boom')).toBeTruthy();
  });
});
