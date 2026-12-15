import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';
import { KpiStrip } from './KpiStrip';

afterEach(cleanup);

describe('KpiStrip', () => {
  it('renders one card per item with its label and value', () => {
    render(
      <MemoryRouter>
        <KpiStrip
          items={[
            { label: 'Service', value: 'Healthy', to: '/metrics' },
            { label: 'Uptime', value: '1h' },
          ]}
        />
      </MemoryRouter>
    );

    expect(screen.getAllByText(/^(Service|Uptime)$/).length).toBe(2);
    expect(screen.getByText('Healthy')).toBeTruthy();
    expect(screen.getByText('1h')).toBeTruthy();
  });

  it('renders linked items with their target and leaves other items non-interactive', () => {
    render(
      <MemoryRouter>
        <KpiStrip
          items={[
            { label: 'Linked', value: 'Details', to: '/metrics' },
            { label: 'Static', value: 'Value' },
          ]}
        />
      </MemoryRouter>
    );

    expect(screen.getByRole('link', { name: /Linked Details/ }).getAttribute('href')).toBe(
      '/metrics'
    );
    expect(screen.queryByRole('link', { name: /Static Value/ })).toBeNull();
  });

  it('renders nothing for an empty item list', () => {
    const { container } = render(
      <MemoryRouter>
        <KpiStrip items={[]} />
      </MemoryRouter>
    );

    expect(container.firstChild).toBeNull();
  });
});
