import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ackAlert, getAlerts } from '../lib/helios';
import type { Alert } from '../lib/helios';
import AlertsPage from './AlertsPage';

vi.mock('../lib/helios', () => ({
  ackAlert: vi.fn(),
  getAlerts: vi.fn(),
  muteAlert: vi.fn(),
  snoozeAlert: vi.fn(),
}));

vi.mock('../components/AlertRoutingSettings', () => ({ default: () => null }));

const ALERTS: Alert[] = [
  {
    id: 'a1',
    source: 'prometheus',
    name: 'HighCPU',
    severity: 'critical',
    labels: { alertname: 'HighCPU', severity: 'critical', instance: 'node-1' },
    acknowledged: false,
    muted_until: null,
    snoozed_until: null,
  },
  {
    id: 'a2',
    source: 'prometheus',
    name: 'DiskSpace',
    severity: 'warning',
    labels: { alertname: 'DiskSpace', severity: 'warning', instance: 'node-2' },
    acknowledged: true,
    muted_until: '2026-12-15T11:00:00Z',
    snoozed_until: null,
  },
];

function renderPage() {
  render(
    <MemoryRouter>
      <AlertsPage />
    </MemoryRouter>
  );
}

beforeEach(() => {
  vi.mocked(ackAlert).mockResolvedValue(undefined);
  vi.mocked(getAlerts).mockResolvedValue(ALERTS);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('AlertsPage', () => {
  it('renders alerts, labels, and related links', async () => {
    renderPage();

    await screen.findByText('System alerts');
    await screen.findByText('HighCPU');

    expect(screen.getByText('DiskSpace')).toBeTruthy();
    expect(screen.getAllByText('critical').length).toBeGreaterThan(0);
    expect(screen.getByText('instance=node-1')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Your notifications' }).getAttribute('href')).toBe(
      '/notifications'
    );
  });

  it('acknowledges an alert', async () => {
    renderPage();
    await screen.findByText('HighCPU');

    fireEvent.click(screen.getAllByRole('button', { name: 'Acknowledge' })[0]);

    await waitFor(() => {
      expect(ackAlert).toHaveBeenCalledWith('a1');
    });
  });

  it('renders the empty state', async () => {
    vi.mocked(getAlerts).mockResolvedValue([]);
    renderPage();

    await screen.findByText('No firing alerts. 🎉');
  });

  it('renders the loading skeleton while fetching', () => {
    vi.mocked(getAlerts).mockReturnValue(new Promise(() => {}));
    renderPage();
    expect(screen.getByLabelText('Loading alerts')).toBeTruthy();
  });

  it('renders the error state with a retry action that reloads', async () => {
    vi.mocked(getAlerts).mockRejectedValueOnce(new Error('failed')).mockResolvedValueOnce(ALERTS);
    renderPage();

    await screen.findByText('Could not load alerts.');
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    await screen.findByText('HighCPU');
  });
});
