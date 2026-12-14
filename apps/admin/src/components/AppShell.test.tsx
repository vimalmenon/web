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
  it('renders the AI Team navigation group', async () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <AppShell>
          <div>child</div>
        </AppShell>
      </MemoryRouter>
    );

    expect(await screen.findByRole('button', { name: 'Agent tools' })).toBeTruthy();
  });

  it('renders the Code Analyst page', async () => {
    render(
      <MemoryRouter initialEntries={['/code-analyst']}>
        <AppShell>
          <div>child</div>
        </AppShell>
      </MemoryRouter>
    );

    expect((await screen.findAllByText('Code Analyst')).length).toBeGreaterThan(0);
  });

  it('lists AI Team links in the requested order', async () => {
    render(
      <MemoryRouter initialEntries={['/code-analyst']}>
        <AppShell>
          <div>child</div>
        </AppShell>
      </MemoryRouter>
    );

    const group = (await screen.findByRole('button', { name: 'Agent tools' })).parentElement;
    expect(Array.from(group?.querySelectorAll('a') ?? [], (link) => link.textContent)).toEqual([
      'Code Analyst',
      'Product Owner',
      'Oracle',
      'UX Designer',
      'Q&A',
      'Wiki',
      'Blog Writer',
      'YouTube Script',
      'Marketing',
    ]);
  });

  it('toggles the team group open and closed', async () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <AppShell>
          <div>child</div>
        </AppShell>
      </MemoryRouter>
    );

    const groupButton = await screen.findByRole('button', {
      name: /Agent tools/,
    });

    expect(groupButton.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(groupButton);
    expect(groupButton.getAttribute('aria-expanded')).toBe('true');
    fireEvent.click(groupButton);
    expect(groupButton.getAttribute('aria-expanded')).toBe('false');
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
