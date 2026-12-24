import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { getAlerts, getHealthProbes } from '../lib/helios';
import ObservabilityHubPage from './ObservabilityHubPage';

vi.mock('../lib/helios', () => ({
  API_BASE: 'https://hestia.completeautomate.com',
  apiHeaders: vi.fn().mockResolvedValue({}),
  getAlerts: vi.fn(),
  getHealthProbes: vi.fn(),
}));

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(cleanup);

describe('ObservabilityHubPage', () => {
  it('renders links to all 9 observability routes', async () => {
    vi.mocked(getAlerts).mockResolvedValue([]);
    vi.mocked(getHealthProbes).mockResolvedValue({ probes: [], status: 'ok', checked_at: '' });

    render(
      <MemoryRouter>
        <ObservabilityHubPage />
      </MemoryRouter>
    );

    expect(screen.getAllByRole('link')).toHaveLength(9);

    for (const [label, href] of [
      ['Architecture', '/architecture'],
      ['System Architecture', '/system'],
      ['Anomalies', '/anomalies'],
      ['Release Notes', '/release-notes'],
      ['Logs', '/logs'],
      ['Activity', '/activity'],
      ['Metrics', '/metrics'],
      ['Alerts', '/alerts'],
      ['Schedules', '/work/schedules'],
    ]) {
      const link = screen.getByRole('link', { name: label });
      expect(link).toBeTruthy();
      expect(link.getAttribute('href')).toBe(href);
    }
  });

  it('shows firing alert count when alerts are firing', async () => {
    vi.mocked(getAlerts).mockResolvedValue([
      {
        id: '1',
        source: 'prometheus',
        name: 'X down',
        severity: 'critical',
        labels: {},
        acknowledged: false,
        muted_until: null,
        snoozed_until: null,
      },
    ]);
    vi.mocked(getHealthProbes).mockResolvedValue({ probes: [], status: 'ok', checked_at: '' });

    render(
      <MemoryRouter>
        <ObservabilityHubPage />
      </MemoryRouter>
    );

    expect(await screen.findByText('1 firing alerts')).toBeTruthy();
  });

  it('degrades gracefully when health fetches fail', async () => {
    vi.mocked(getAlerts).mockRejectedValue(new Error('alerts unavailable'));
    vi.mocked(getHealthProbes).mockRejectedValue(new Error('probes unavailable'));

    render(
      <MemoryRouter>
        <ObservabilityHubPage />
      </MemoryRouter>
    );

    expect(await screen.findByText('Alerts unavailable')).toBeTruthy();
    expect(await screen.findByText('Probes unavailable')).toBeTruthy();
    expect(screen.getAllByRole('link').length).toBe(9);
  });

  it('shows loading skeletons while health fetches are pending', () => {
    vi.mocked(getAlerts).mockReturnValue(new Promise(() => {}));
    vi.mocked(getHealthProbes).mockReturnValue(new Promise(() => {}));

    render(
      <MemoryRouter>
        <ObservabilityHubPage />
      </MemoryRouter>
    );

    expect(screen.getAllByText('Loading')).toHaveLength(2);
  });

  it('shows empty states when health data is empty', async () => {
    vi.mocked(getAlerts).mockResolvedValue([]);
    vi.mocked(getHealthProbes).mockResolvedValue({ probes: [], status: 'ok', checked_at: '' });

    render(
      <MemoryRouter>
        <ObservabilityHubPage />
      </MemoryRouter>
    );

    expect(await screen.findByText('No firing alerts')).toBeTruthy();
    expect(await screen.findByText('No health probes reported')).toBeTruthy();
  });

  it('retries failed health fetches', async () => {
    vi.mocked(getAlerts)
      .mockRejectedValueOnce(new Error('alerts unavailable'))
      .mockResolvedValueOnce([]);
    vi.mocked(getHealthProbes)
      .mockRejectedValueOnce(new Error('probes unavailable'))
      .mockResolvedValueOnce({
        probes: [
          {
            name: 'api',
            status: 'ok',
            latency_ms: 10,
            error: null,
            failure_state: null,
            checked_at: '',
          },
        ],
        status: 'ok',
        checked_at: '',
      });

    render(
      <MemoryRouter>
        <ObservabilityHubPage />
      </MemoryRouter>
    );

    expect((await screen.findAllByRole('alert'))[0].textContent).toContain('Alerts unavailable');
    expect(screen.getAllByRole('alert')[1].textContent).toContain('Probes unavailable');
    expect(screen.getAllByRole('alert')).toHaveLength(2);
    fireEvent.click(screen.getAllByRole('button', { name: 'Retry' })[0]);

    await waitFor(() => {
      expect(screen.queryByRole('alert')).toBeNull();
      expect(screen.getByText('No firing alerts')).toBeTruthy();
      expect(screen.getByText('1 ok · 0 failing')).toBeTruthy();
    });
  });
});
