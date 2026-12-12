import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import AlertRoutingSettings from './AlertRoutingSettings';
import { getAlertRouting, updateAlertRouting } from '../lib/helios';
import type { AlertRoutingTier } from '../lib/helios';

vi.mock('../lib/helios', () => ({
  getAlertRouting: vi.fn(),
  updateAlertRouting: vi.fn(),
  ALERT_CHANNELS: ['webpush', 'telegram', 'email', 'inapp'],
}));

const tiers: AlertRoutingTier[] = [
  {
    tier: 'critical',
    channels: ['webpush', 'telegram', 'email'],
    ack_minutes: 15,
    escalate_to: 'primary',
    business_hours_only: false,
    enabled: true,
  },
  {
    tier: 'warning',
    channels: ['email', 'inapp'],
    ack_minutes: 480,
    escalate_to: 'primary',
    business_hours_only: true,
    enabled: true,
  },
  {
    tier: 'info',
    channels: ['inapp'],
    ack_minutes: 0,
    escalate_to: 'none',
    business_hours_only: false,
    enabled: true,
  },
];

describe('AlertRoutingSettings', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getAlertRouting).mockResolvedValue(tiers);
    vi.mocked(updateAlertRouting).mockImplementation(async (tier, data) => ({
      ...tiers.find((item) => item.tier === tier)!,
      ...data,
    }));
  });

  afterEach(cleanup);

  it('renders all three tiers', async () => {
    render(<AlertRoutingSettings />);

    await waitFor(() => expect(screen.getByRole('heading', { name: /critical/i })).toBeTruthy());

    expect(screen.getByRole('button', { name: /Save critical/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Save warning/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Save info/i })).toBeTruthy();
  });

  it('reflects seeded channels (critical has telegram checked)', async () => {
    render(<AlertRoutingSettings />);

    await waitFor(() => expect(screen.getByRole('heading', { name: /critical/i })).toBeTruthy());

    const telegram = screen.getByLabelText('critical channels telegram') as HTMLInputElement;
    const infoInapp = screen.getByLabelText('info channels inapp') as HTMLInputElement;

    expect(telegram.checked).toBe(true);
    expect(infoInapp.checked).toBe(true);
  });

  it('toggling a channel updates and saves', async () => {
    render(<AlertRoutingSettings />);

    await waitFor(() => expect(screen.getByRole('heading', { name: /critical/i })).toBeTruthy());

    fireEvent.click(screen.getByLabelText('critical channels email'));
    fireEvent.click(screen.getByRole('button', { name: /Save critical/i }));

    await waitFor(() => expect(vi.mocked(updateAlertRouting)).toHaveBeenCalled());

    const [calledTier, payload] = vi.mocked(updateAlertRouting).mock.calls[0];
    expect(calledTier).toBe('critical');
    expect(Array.isArray(payload.channels)).toBe(true);
    expect((payload.channels ?? []).includes('email')).toBe(false);
  });

  it('changing ack minutes saves the new value', async () => {
    render(<AlertRoutingSettings />);

    await waitFor(() => expect(screen.getByRole('heading', { name: /critical/i })).toBeTruthy());

    fireEvent.change(screen.getByLabelText('warning ack minutes'), {
      target: { value: '30' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Save warning/i }));

    await waitFor(() => expect(vi.mocked(updateAlertRouting)).toHaveBeenCalled());

    const [calledTier, payload] = vi.mocked(updateAlertRouting).mock.calls[0];
    expect(calledTier).toBe('warning');
    expect(payload.ack_minutes).toBe(30);
  });

  it('shows error when load fails', async () => {
    vi.mocked(getAlertRouting).mockRejectedValue(new Error('x'));

    render(<AlertRoutingSettings />);

    await waitFor(() => expect(screen.getByRole('alert')).toBeTruthy());
  });
});
