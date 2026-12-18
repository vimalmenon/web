import { cleanup, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { afterEach, expect, it, vi } from 'vitest';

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

afterEach(cleanup);

it.each(['/about/', '/about'])('renders %s inside the shared app shell', (path) => {
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>
  );

  expect(screen.getByRole('heading', { name: 'About', level: 1 })).toBeTruthy();
  expect(screen.getByTestId('app-shell').textContent).toContain('About');
  expect(screen.queryByRole('heading', { name: /^(Dashboard|Service bookmarks)$/ })).toBeNull();
});

it('matches the About route without following the wildcard redirect', () => {
  function CurrentPath() {
    return <output>{useLocation().pathname}</output>;
  }

  render(
    <MemoryRouter initialEntries={['/about/']}>
      <App />
      <CurrentPath />
    </MemoryRouter>
  );

  expect(screen.getByRole('heading', { name: 'About', level: 1 })).toBeTruthy();
  expect(screen.getByRole('status').textContent).toBe('/about/');
});
