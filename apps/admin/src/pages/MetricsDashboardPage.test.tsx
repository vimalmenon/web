import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import MetricsDashboardPage from './MetricsDashboardPage';
import { getServiceMetrics } from '../lib/helios';
import type { ServiceMetrics } from '../lib/helios';
import { chooseSelectOption } from '../test/select';

vi.mock('../lib/helios', () => ({
  getServiceMetrics: vi.fn(),
  freshness: vi.fn(() => ({ label: '2 min ago', stale: false })),
}));

type TelemetryState = 'fresh' | 'stale' | 'no_data';

const makeMetrics = (
  overall: TelemetryState,
  seriesStates: Record<string, TelemetryState>
): ServiceMetrics => ({
  name: 'hestia',
  metrics: Object.keys(seriesStates).map((key) => ({
    key,
    label: key.toUpperCase(),
    unit: 'cores',
    values: seriesStates[key] === 'no_data' ? [] : [{ ts: (Date.now() / 1000) | 0, value: 1.5 }],
    point_count: seriesStates[key] === 'no_data' ? 0 : 1,
    last_ts: seriesStates[key] === 'no_data' ? null : (Date.now() / 1000) | 0,
    state: seriesStates[key],
  })),
  telemetry: {
    state: overall,
    stale_after_s: 300,
    last_sample_ts: null,
    now_ts: Math.floor(Date.now() / 1000),
    series: seriesStates,
  },
});

async function loadWith(data: ServiceMetrics) {
  vi.mocked(getServiceMetrics).mockResolvedValue(data);
  render(<MetricsDashboardPage />);
  fireEvent.click(screen.getByRole('button', { name: /Load metrics/i }));
  await screen.findByText(/Telemetry is live\.|Telemetry is stale|No telemetry received/);
}

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(cleanup);

describe('MetricsDashboardPage telemetry', () => {
  it('live banner + live badges', async () => {
    await loadWith(makeMetrics('fresh', { cpu: 'fresh', memory: 'fresh' }));

    await screen.findByText('Telemetry is live.');
    expect(screen.getAllByText('live').length).toBeGreaterThanOrEqual(1);
  });

  it('no_data banner + no data badges', async () => {
    await loadWith(makeMetrics('no_data', { cpu: 'no_data', memory: 'no_data' }));

    await screen.findByText(/No telemetry received/);
    expect(screen.getAllByText('no data').length).toBeGreaterThanOrEqual(1);
    expect(screen.queryAllByText('live')).toHaveLength(0);
  });

  it('stale banner + stale badges', async () => {
    await loadWith(makeMetrics('stale', { cpu: 'stale' }));

    await screen.findByText(/Telemetry is stale/);
    expect(screen.getAllByText('stale').length).toBeGreaterThanOrEqual(1);
  });

  it('per-card state differs from overall (mixed)', async () => {
    await loadWith(makeMetrics('no_data', { cpu: 'fresh', memory: 'no_data' }));

    await screen.findByText(/No telemetry received/);
    expect(screen.getAllByText('live').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('no data').length).toBeGreaterThanOrEqual(1);
  });

  it('point count + unit footer renders', async () => {
    await loadWith(makeMetrics('fresh', { cpu: 'fresh' }));

    await screen.findByText('Telemetry is live.');
    expect(screen.getAllByText(/points/).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/cores/).length).toBeGreaterThanOrEqual(1);
  });

  it('renders metric labels', async () => {
    await loadWith(makeMetrics('fresh', { cpu: 'fresh', mem: 'fresh' }));

    await screen.findByText('Telemetry is live.');
    expect(screen.getByText('CPU')).toBeTruthy();
    expect(screen.getByText('MEM')).toBeTruthy();
  });

  it('does not render banner before load', () => {
    render(<MetricsDashboardPage />);

    expect(screen.queryByText('Telemetry is live.')).toBeNull();
  });

  it('load calls getServiceMetrics with defaults', async () => {
    await loadWith(makeMetrics('fresh', { cpu: 'fresh' }));

    expect(getServiceMetrics).toHaveBeenCalledWith('hestia', '1h', '1m');
  });

  it('shows the initial empty state before loading', () => {
    render(<MetricsDashboardPage />);

    expect(screen.getByText('Select a service and time range, then load metrics.')).toBeTruthy();
    expect(getServiceMetrics).not.toHaveBeenCalled();
  });

  it('shows loading state while metrics are pending', () => {
    vi.mocked(getServiceMetrics).mockReturnValue(new Promise(() => {}));
    render(<MetricsDashboardPage />);
    fireEvent.click(screen.getByRole('button', { name: /Load metrics/i }));

    expect(screen.getByText('Loading')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Loading…' }).hasAttribute('disabled')).toBe(true);
  });

  it('retries a failed metrics load', async () => {
    vi.mocked(getServiceMetrics)
      .mockRejectedValueOnce(new Error('boom'))
      .mockResolvedValueOnce(makeMetrics('fresh', { cpu: 'fresh' }));
    render(<MetricsDashboardPage />);
    fireEvent.click(screen.getByRole('button', { name: /Load metrics/i }));

    expect((await screen.findByRole('alert')).textContent).toContain('Could not load metrics.');
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));

    await waitFor(() => {
      expect(screen.getByText('Telemetry is live.')).toBeTruthy();
      expect(screen.queryByRole('alert')).toBeNull();
    });
  });

  it('shows an empty state when no metrics are returned', async () => {
    vi.mocked(getServiceMetrics).mockResolvedValue(makeMetrics('fresh', {}));
    render(<MetricsDashboardPage />);
    fireEvent.click(screen.getByRole('button', { name: /Load metrics/i }));

    expect(
      await screen.findByText('No metrics available for this service and range.')
    ).toBeTruthy();
    expect(screen.queryByText('CPU')).toBeNull();
  });
});
describe('MetricsDashboardPage coverage', () => {
  const card = (key: string, unit: string, value: number) => ({
    key,
    label: key.toUpperCase(),
    unit,
    values: [{ ts: Math.floor(Date.now() / 1000), value }],
    point_count: 1,
    last_ts: Math.floor(Date.now() / 1000),
    state: 'fresh' as const,
  });

  const metricsWith = (cards: ReturnType<typeof card>[]): ServiceMetrics => ({
    name: 'hestia',
    metrics: cards,
    telemetry: {
      state: 'fresh',
      stale_after_s: 300,
      last_sample_ts: null,
      now_ts: Math.floor(Date.now() / 1000),
      series: Object.fromEntries(cards.map((c) => [c.key, 'fresh'])),
    },
  });

  it('selects render and change', async () => {
    vi.mocked(getServiceMetrics).mockResolvedValue(makeMetrics('fresh', { cpu: 'fresh' }));
    render(<MetricsDashboardPage />);

    await chooseSelectOption(screen.getByRole('combobox', { name: /^Service\b/ }), 'Clio');
    await chooseSelectOption(screen.getByRole('combobox', { name: /^Time range\b/ }), '1 hour');
    fireEvent.click(screen.getByRole('button', { name: /Load metrics/i }));

    await screen.findByText(/Telemetry is live\.|No telemetry|stale/);
    expect(getServiceMetrics).toHaveBeenCalledWith('clio', '1h', '1m');
  });

  it('bytes units format (GiB/MiB/KiB/B)', async () => {
    vi.mocked(getServiceMetrics).mockResolvedValue(
      metricsWith([
        card('cpu', 'bytes', 2 * 1024 ** 3),
        card('mem', 'bytes', 2 * 1024 ** 2),
        card('rx', 'bytes', 2048),
        card('tx', 'bytes', 500),
      ])
    );
    render(<MetricsDashboardPage />);
    fireEvent.click(screen.getByRole('button', { name: /Load metrics/i }));

    await screen.findByText('Telemetry is live.');
    expect(screen.getByText(/GiB/)).toBeTruthy();
    expect(screen.getByText(/MiB/)).toBeTruthy();
    expect(screen.getByText(/KiB/)).toBeTruthy();
    expect(screen.getByText(/\bB\b/)).toBeTruthy();
  });

  it('bytes/s unit formats', async () => {
    vi.mocked(getServiceMetrics).mockResolvedValue(
      metricsWith([card('rx', 'bytes/s', 2 * 1024 ** 2)])
    );
    render(<MetricsDashboardPage />);
    fireEvent.click(screen.getByRole('button', { name: /Load metrics/i }));

    await screen.findByText('Telemetry is live.');
    expect(screen.getByText(/MiB\/s/)).toBeTruthy();
  });

  it('cores + count units', async () => {
    vi.mocked(getServiceMetrics).mockResolvedValue(
      metricsWith([
        card('cpu', 'cores', 0.123),
        card('requests', 'count', 7),
        card('custom', 'widgets', 1.234),
      ])
    );
    render(<MetricsDashboardPage />);
    fireEvent.click(screen.getByRole('button', { name: /Load metrics/i }));

    await screen.findByText('Telemetry is live.');
    expect(screen.getByText(/0\.123 cores/)).toBeTruthy();
    expect(screen.getByText(/^7$/)).toBeTruthy();
    expect(screen.getByText(/1\.23 widgets/)).toBeTruthy();
  });

  it('Sparkline real points render path', async () => {
    const data = makeMetrics('fresh', { cpu: 'fresh' });
    data.metrics[0].values = [
      { ts: 1, value: 1 },
      { ts: 2, value: 2 },
    ];
    data.metrics[0].point_count = 2;

    vi.mocked(getServiceMetrics).mockResolvedValue(data);
    render(<MetricsDashboardPage />);
    fireEvent.click(screen.getByRole('button', { name: /Load metrics/i }));

    await screen.findByText('Telemetry is live.');
    expect(screen.getByText('CPU')).toBeTruthy();
    expect(screen.queryByText('no data')).toBeNull();
  });

  it('error state on load failure', async () => {
    vi.mocked(getServiceMetrics).mockRejectedValue(new Error('boom'));
    render(<MetricsDashboardPage />);
    fireEvent.click(screen.getByRole('button', { name: /Load metrics/i }));

    await screen.findByText('Could not load metrics.');
  });

  it('successful load has no error text', async () => {
    await loadWith(makeMetrics('fresh', { cpu: 'fresh' }));

    expect(screen.queryByText('Could not load metrics.')).toBeNull();
  });
});
