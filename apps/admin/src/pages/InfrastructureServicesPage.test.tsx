import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import InfrastructureServicesPage from './InfrastructureServicesPage';

vi.mock('../lib/helios', () => ({
  API_BASE: 'https://hestia.completeautomate.com',
  apiHeaders: vi.fn().mockResolvedValue({}),
}));

function renderPage() {
  return render(
    <MemoryRouter>
      <InfrastructureServicesPage />
    </MemoryRouter>
  );
}

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => {
  cleanup();
});

describe('InfrastructureServicesPage', () => {
  it('shows the error state with a Retry button on fetch failure', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ ok: false, status: 500, statusText: 'Internal Server Error' })
    );
    renderPage();

    expect(await screen.findByRole('alert')).toBeTruthy();
    const retry = screen.getByRole('button', { name: 'Retry' });
    expect(retry).toBeTruthy();

    fireEvent.click(retry);
    await waitFor(() => expect(fetch).toHaveBeenCalledTimes(2));
  });

  it('renders services once they load', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({
          items: [
            {
              service: {
                name: 'hestia',
                namespace: 'microservices',
                type: 'ClusterIP',
                clusterIP: '10.0.0.1',
                externalIP: 'none',
                ports: ['8000/TCP'],
                age: '1d',
              },
              pods: [],
              health: 'healthy',
            },
          ],
        }),
      })
    );
    renderPage();

    expect(await screen.findByText('hestia')).toBeTruthy();
  });

  it('renders pods with varied statuses and health', async () => {
    const healthySvc = {
      service: {
        name: 'hestia',
        namespace: 'microservices',
        type: 'ClusterIP',
        clusterIP: '10.0.0.1',
        externalIP: 'none',
        ports: ['8000/TCP'],
        age: '1d',
      },
      pods: [{ name: 'hestia-abc', status: 'Running', ready: '1/1', restarts: 0, age: '1d' }],
      health: 'healthy',
    };
    const degradedSvc = {
      service: {
        name: 'pythia',
        namespace: 'microservices',
        type: 'ClusterIP',
        clusterIP: '10.0.0.2',
        externalIP: 'none',
        ports: ['8000/TCP'],
        age: '2d',
      },
      pods: [
        { name: 'pythia-api-1', status: 'Pending', ready: '0/1', restarts: 0, age: '1h' },
        { name: 'pythia-api-2', status: 'Running', ready: '1/1', restarts: 3, age: '2h' },
      ],
      health: 'degraded',
    };
    const downSvc = {
      service: {
        name: 'athena',
        namespace: 'microservices',
        type: 'ClusterIP',
        clusterIP: '10.0.0.3',
        externalIP: 'none',
        ports: ['8000/TCP'],
        age: '3d',
      },
      pods: [
        { name: 'athena-1', status: 'CrashLoopBackOff', ready: '0/1', restarts: 5, age: '30m' },
      ],
      health: 'down',
    };
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({ items: [healthySvc, degradedSvc, downSvc] }),
      })
    );
    renderPage();

    expect(await screen.findByText('healthy')).toBeTruthy();
    expect(screen.getByText('degraded')).toBeTruthy();
    expect(screen.getByText('down')).toBeTruthy();

    expect(screen.getAllByText('Running').length).toBeGreaterThan(0);
    expect(screen.getByText('Pending')).toBeTruthy();
    expect(screen.getByText('CrashLoopBackOff')).toBeTruthy();

    expect(screen.getByText('3 restarts')).toBeTruthy();
    expect(screen.getByText('5 restarts')).toBeTruthy();
  });
});
