import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import ConnectionBanner from './ConnectionBanner';

let online = true;
const refresh = vi.fn();
let healthError = '';

vi.mock('../hooks/useNetworkStatus', () => ({
  useNetworkStatus: () => online,
}));

vi.mock('../hooks/useSelfHealth', () => ({
  useSelfHealth: () => ({ error: healthError, refresh }),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  online = true;
  healthError = '';
});

describe('ConnectionBanner', () => {
  it('renders offline banner when offline', () => {
    online = false;
    render(<ConnectionBanner />);
    expect(screen.getByRole('alert')).toBeTruthy();
    expect(screen.getByText("You're offline")).toBeTruthy();
  });

  it('renders backend unavailable banner when health error', () => {
    healthError = 'Network error';
    render(<ConnectionBanner />);
    expect(screen.getByRole('alert')).toBeTruthy();
    expect(screen.getByText('Backend unavailable')).toBeTruthy();
    expect(screen.getByText(/Network error/)).toBeTruthy();
  });

  it('calls refresh on Retry button click', async () => {
    const user = userEvent.setup();
    healthError = 'Network error';
    render(<ConnectionBanner />);
    await user.click(screen.getByRole('button', { name: 'Retry' }));
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it('renders nothing when online and no health error', () => {
    const { container } = render(<ConnectionBanner />);
    expect(container.firstChild).toBeNull();
  });
});
