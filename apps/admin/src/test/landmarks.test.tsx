import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({ error: null, signOut: vi.fn() }),
}));
vi.mock('../lib/helios', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../lib/helios')>()),
  getWikiArticle: vi.fn().mockResolvedValue({ title: '' }),
}));
vi.mock('../lib/oracle', () => ({
  getScopeProfileState: vi.fn().mockResolvedValue({
    profiles: [],
    activeProfile: '',
    allocations: { admin: 20, vimalmenon: 30, completeautomate: 50 },
  }),
}));

import AppShell from '../components/AppShell';
import { ActiveProfileProvider } from '../lib/activeProfile';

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

afterEach(cleanup);

describe('admin app landmarks', () => {
  it('exposes navigation, main, and banner landmark roles through the rendered admin shell', () => {
    render(
      <MemoryRouter initialEntries={['/sophia-qa']}>
        <ActiveProfileProvider>
          <AppShell>
            <div>child</div>
          </AppShell>
        </ActiveProfileProvider>
      </MemoryRouter>
    );

    const banner = screen.getByRole('banner');
    const main = screen.getByRole('main');
    const navigation = screen.getByRole('navigation', { name: 'Sections' });
    const breadcrumb = screen.getByRole('navigation', { name: 'Breadcrumb' });

    expect(screen.getAllByRole('banner')).toHaveLength(1);
    expect(screen.getAllByRole('main')).toHaveLength(1);
    expect(screen.getAllByRole('navigation', { name: 'Sections' })).toHaveLength(1);
    expect(screen.getAllByRole('navigation', { name: 'Breadcrumb' })).toHaveLength(1);
    expect(banner).toBeTruthy();
    expect(main).toBeTruthy();
    expect(navigation).toBeTruthy();
    expect(banner.tagName).toBe('HEADER');
    expect(main.tagName).toBe('MAIN');
    expect(navigation.tagName).toBe('NAV');
    expect(breadcrumb.tagName).toBe('NAV');
    const navigations = screen.getAllByRole('navigation');
    expect(navigations).toEqual(expect.arrayContaining([navigation, breadcrumb]));
    expect(navigations.length).toBeGreaterThanOrEqual(2);
    expect(main).not.toBe(navigation);
    expect(banner).not.toBe(main);
  });
});
