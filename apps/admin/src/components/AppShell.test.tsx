import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import AppShell from './AppShell';

const signOutMock = vi.hoisted(() => vi.fn());

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({ error: null, signOut: signOutMock }),
}));

vi.mock('../auth/cognito', () => ({
  getCognitoEmail: vi.fn().mockResolvedValue(''),
}));

beforeAll(() => {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation((media: string) => ({
      matches: false,
      media,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
});

beforeEach(() => {
  signOutMock.mockClear();
});

afterEach(cleanup);

describe('AppShell', () => {
  it('renders a single AI Team group', async () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <AppShell>
          <div>child</div>
        </AppShell>
      </MemoryRouter>
    );

    expect(await screen.findByRole('link', { name: 'AI Team' })).toBeTruthy();
    expect(screen.queryByText('Agent tools')).toBeNull();
  });

  it('links the AI Team group header to /agents', async () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <AppShell>
          <div>child</div>
        </AppShell>
      </MemoryRouter>
    );

    expect((await screen.findByRole('link', { name: 'AI Team' })).getAttribute('href')).toBe(
      '/agents'
    );
  });

  it('renders AI Team as a single link without a section toggle', async () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <AppShell>
          <div>child</div>
        </AppShell>
      </MemoryRouter>
    );

    expect(await screen.findByRole('link', { name: 'AI Team' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Toggle AI Team section' })).toBeNull();
  });

  it('does not list AI Team tools as sidebar sub-items', async () => {
    render(
      <MemoryRouter initialEntries={['/agents']}>
        <AppShell>
          <div>child</div>
        </AppShell>
      </MemoryRouter>
    );

    expect(screen.queryByText('Code Analyst')).toBeNull();
  });

  it('opens and closes the mobile navigation', async () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <AppShell>
          <div>child</div>
        </AppShell>
      </MemoryRouter>
    );

    fireEvent.click(await screen.findByRole('button', { name: /Open navigation/ }));
    fireEvent.click(screen.getByRole('button', { name: /Close navigation/ }));
  });

  it('opens the profile menu and signs out', async () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <AppShell>
          <div>child</div>
        </AppShell>
      </MemoryRouter>
    );

    fireEvent.click(
      await screen.findByRole('button', {
        name: /Open profile menu for Account/,
      })
    );
    fireEvent.click(screen.getByRole('menuitem', { name: 'Sign out' }));

    expect(signOutMock).toHaveBeenCalled();
  });
});
