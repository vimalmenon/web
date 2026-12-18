import { cleanup, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({ status: 'authenticated', isAdmin: true }),
}));
vi.mock('../context/HeliosDataContext', () => ({
  useHeliosData: () => ({ fetchLeadDetail: vi.fn() }),
  HeliosDataProvider: ({ children }: { children: ReactNode }) => <>{children}</>,
}));
vi.mock('../context/ProductOwnerDataContext', () => ({
  ProductOwnerDataProvider: ({ children }: { children: ReactNode }) => <>{children}</>,
}));
vi.mock('../components/AppShell', () => ({
  default: ({ children }: { children: ReactNode }) => <div data-testid="app-shell">{children}</div>,
}));
vi.mock('../lib/telemetry', () => ({ trackEvent: vi.fn() }));

import App from '../App';
import Analytics from './Analytics';

afterEach(cleanup);

describe('Analytics page shell', () => {
  it('renders the PageHeader title and Card shell when navigating to /analytics', () => {
    render(
      <MemoryRouter initialEntries={['/analytics']}>
        <App />
      </MemoryRouter>
    );

    expect(screen.getByRole('heading', { level: 1, name: 'Analytics' })).toBeTruthy();
    expect(screen.getByRole('heading', { level: 2, name: 'Business analytics' })).toBeTruthy();
    expect(
      screen.getByText('Business analytics for leads, response time, and portfolio value.')
    ).toBeTruthy();
    expect(screen.getByTestId('app-shell').textContent).toContain('Analytics');
  });

  it('composes the shell from the shared PageHeader and Card primitives', () => {
    const { container } = render(<Analytics />);

    expect(container.querySelector('h1')?.textContent).toBe('Analytics');
    const card = container.querySelector('section');
    expect(card?.className).toContain('rounded-card');
    expect(card?.textContent).toContain('Business analytics');
  });
});
