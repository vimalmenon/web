import { cleanup, render, screen } from '@testing-library/react';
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
  it('renders links to all 8 observability routes', async () => {
    vi.mocked(getAlerts).mockResolvedValue([]);
    vi.mocked(getHealthProbes).mockResolvedValue({ probes: [], status: 'ok', checked_at: '' });

    render(
      <MemoryRouter>
        <ObservabilityHubPage />
      </MemoryRouter>
    );

    for (const [label, href] of [
      ['Architecture', '/architecture'],
      ['Anomalies', '/anomalies'],
      ['Release Notes', '/release-notes'],
      ['Logs', '/logs'],
      ['Activity', '/activity'],
      ['Metrics', '/metrics'],
      ['Alerts', '/alerts'],
      ['Schedules', '/schedules'],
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
    expect(screen.getAllByRole('link').length).toBe(8);
  });
});
