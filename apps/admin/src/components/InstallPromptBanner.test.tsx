import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import InstallPromptBanner from './InstallPromptBanner';

const promptInstall = vi.fn();
const dismiss = vi.fn();
let canInstall = true;
let installed = false;

vi.mock('../hooks/useInstallPrompt', () => ({
  useInstallPrompt: () => ({ canInstall, installed, promptInstall, dismiss }),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  canInstall = true;
  installed = false;
});

describe('InstallPromptBanner', () => {
  it('renders install prompt when installable', () => {
    render(<InstallPromptBanner />);
    expect(screen.getByRole('region', { name: 'Install app' })).toBeTruthy();
    expect(screen.getByText('Install the Admin app')).toBeTruthy();
  });

  it('calls promptInstall on Install click', async () => {
    const user = userEvent.setup();
    render(<InstallPromptBanner />);
    await user.click(screen.getByRole('button', { name: 'Install' }));
    expect(promptInstall).toHaveBeenCalledTimes(1);
  });

  it('calls dismiss on dismiss click', async () => {
    const user = userEvent.setup();
    render(<InstallPromptBanner />);
    await user.click(screen.getByRole('button', { name: 'Dismiss install prompt' }));
    expect(dismiss).toHaveBeenCalledTimes(1);
  });

  it('renders nothing when cannot install', () => {
    canInstall = false;
    const { container } = render(<InstallPromptBanner />);
    expect(container.firstChild).toBeNull();
  });

  it('renders nothing when already installed', () => {
    installed = true;
    const { container } = render(<InstallPromptBanner />);
    expect(container.firstChild).toBeNull();
  });
});
