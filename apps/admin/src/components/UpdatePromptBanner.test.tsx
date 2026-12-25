import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import UpdatePromptBanner from './UpdatePromptBanner';

const dismiss = vi.fn();
const reload = vi.fn();
let updateAvailable = true;

vi.mock('../hooks/useServiceWorkerUpdate', () => ({
  useServiceWorkerUpdate: () => ({ updateAvailable, dismiss, reload }),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  updateAvailable = true;
});

describe('UpdatePromptBanner', () => {
  it('renders update banner when update available', () => {
    render(<UpdatePromptBanner />);
    expect(screen.getByRole('region', { name: 'New version available' })).toBeTruthy();
    expect(screen.getByText('New version available')).toBeTruthy();
  });

  it('calls reload on Reload click', async () => {
    const user = userEvent.setup();
    render(<UpdatePromptBanner />);
    await user.click(screen.getByRole('button', { name: 'Reload' }));
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('calls dismiss on dismiss click', async () => {
    const user = userEvent.setup();
    render(<UpdatePromptBanner />);
    await user.click(screen.getByRole('button', { name: 'Dismiss update prompt' }));
    expect(dismiss).toHaveBeenCalledTimes(1);
  });

  it('renders nothing when no update available', () => {
    updateAvailable = false;
    const { container } = render(<UpdatePromptBanner />);
    expect(container.firstChild).toBeNull();
  });
});
