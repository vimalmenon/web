import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import SignInPage from './SignInPage';

const signInWithGoogle = vi.fn();
const retry = vi.fn();
let authState = {
  status: 'signed-out' as string,
  error: '' as string,
  signInWithGoogle,
  retry,
};

vi.mock('../context/AuthContext', () => ({
  useAuth: () => authState,
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  authState = { status: 'signed-out', error: '', signInWithGoogle, retry };
});

describe('SignInPage', () => {
  it('renders sign in heading and button', () => {
    render(<SignInPage />);
    expect(screen.getByRole('heading', { name: 'Sign in' })).toBeTruthy();
    const button = screen.getByRole('button', { name: /continue with google/i });
    expect(button).toBeTruthy();
  });

  it('calls signInWithGoogle on button click', async () => {
    const user = userEvent.setup();
    render(<SignInPage />);
    await user.click(screen.getByRole('button', { name: /continue with google/i }));
    expect(signInWithGoogle).toHaveBeenCalledTimes(1);
  });

  it('shows unconfigured notice when status is unconfigured', () => {
    authState = { ...authState, status: 'unconfigured' };
    render(<SignInPage />);
    expect(screen.getByRole('status')).toBeTruthy();
    expect(screen.getByText(/Cognito is not configured/i)).toBeTruthy();
  });

  it('disables button when unconfigured', () => {
    authState = { ...authState, status: 'unconfigured' };
    render(<SignInPage />);
    const button = screen.getByRole('button', {
      name: /continue with google/i,
    }) as HTMLButtonElement;
    expect(button.disabled).toBe(true);
  });

  it('shows checking session when loading', () => {
    authState = { ...authState, status: 'loading' };
    render(<SignInPage />);
    const button = screen.getByRole('button', { name: /checking session/i }) as HTMLButtonElement;
    expect(button.disabled).toBe(true);
  });

  it('shows error message and retry button on error status', async () => {
    authState = { ...authState, status: 'error', error: 'Something went wrong' };
    const user = userEvent.setup();
    render(<SignInPage />);
    expect(screen.getByRole('alert')).toBeTruthy();
    expect(screen.getByText('Something went wrong')).toBeTruthy();
    const retryButton = screen.getByRole('button', { name: /try again/i });
    await user.click(retryButton);
    expect(retry).toHaveBeenCalledTimes(1);
  });
});
