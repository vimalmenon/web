import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import AccessDeniedPage from './AccessDeniedPage';

const signOut = vi.fn();

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({ signOut }),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('AccessDeniedPage', () => {
  it('renders access denied heading and message', () => {
    render(<AccessDeniedPage />);
    expect(screen.getByRole('heading', { name: 'Access denied' })).toBeTruthy();
    expect(screen.getByText(/isn't authorized for the admin dashboard/i)).toBeTruthy();
  });

  it('calls signOut on button click', async () => {
    const user = userEvent.setup();
    render(<AccessDeniedPage />);
    await user.click(screen.getByRole('button', { name: /sign out/i }));
    expect(signOut).toHaveBeenCalledTimes(1);
  });

  it('shows Admin label', () => {
    render(<AccessDeniedPage />);
    expect(screen.getByText('Admin')).toBeTruthy();
  });
});
