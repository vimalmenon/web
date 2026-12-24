import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Link, MemoryRouter, useLocation } from 'react-router-dom';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { ACTIVE_PROFILE_STORAGE_KEY, ActiveProfileProvider } from '../lib/activeProfile';
import { getScopeProfileState, type ScopeProfileState } from '../lib/oracle';
import { OBSERVABILITY_HUB } from '../nav/hubs';
import AppShell, { ActiveProfileSwitcher } from './AppShell';

const signOutMock = vi.hoisted(() => vi.fn());

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({ error: null, signOut: signOutMock }),
}));

vi.mock('../auth/cognito', () => ({
  getCognitoEmail: vi.fn().mockResolvedValue(''),
}));

vi.mock('../lib/helios', async (importOriginal) => ({
  ...(await importOriginal()),
  getWikiArticle: vi.fn().mockResolvedValue({ title: '' }),
}));

vi.mock('../lib/oracle', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../lib/oracle')>()),
  getScopeProfileState: vi.fn(),
}));

const profileState: ScopeProfileState = {
  profiles: [
    { name: 'admin', label: 'Admin' },
    { name: 'completeautomate', label: 'Complete Automate' },
    { name: 'vimalmenon', label: 'Vimal Menon' },
  ].map((profile) => ({
    ...profile,
    scope_text: '',
    in_scope: [],
    out_of_scope: [],
    created_at: null,
    updated_at: null,
  })),
  activeProfile: 'admin',
  allocations: { admin: 20, vimalmenon: 30, completeautomate: 50 },
};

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
  localStorage.clear();
  vi.mocked(getScopeProfileState).mockReset().mockResolvedValue(profileState);
});

afterEach(cleanup);

function renderShell(path: string, child = <div>child</div>) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <ActiveProfileProvider>
        <AppShell>{child}</AppShell>
      </ActiveProfileProvider>
    </MemoryRouter>
  );
  return within(screen.getByRole('navigation', { name: 'Sections' }));
}

const observabilityToggle = 'Toggle Observability section';

describe('AppShell', () => {
  it('renders header, navigation and main landmarks without a shell-level heading', () => {
    renderShell('/');
    expect(screen.getByRole('banner')).toBeTruthy();
    expect(screen.getByRole('navigation', { name: 'Sections' })).toBeTruthy();
    expect(screen.getByRole('main')).toBeTruthy();
    expect(screen.queryByRole('heading', { level: 1 })).toBeNull();
  });

  it('lets the Knowledge Hub own the main landmark', () => {
    const navigation = renderShell('/knowledge-hub', <main aria-label="Knowledge Hub" />);

    expect(screen.getAllByRole('main')).toHaveLength(1);
    expect(screen.getByRole('main', { name: 'Knowledge Hub' })).toBeTruthy();
    expect(navigation.getByRole('link', { name: 'Knowledge Hub' })).toHaveAttribute(
      'aria-current',
      'page'
    );
  });

  it('renders no div elements with click handlers as interactive controls', () => {
    renderShell('/');
    const interactiveRole =
      /^(button|link|menuitem|menuitemcheckbox|menuitemradio|tab|option|checkbox|radio|switch)$/;
    const controls = Array.from(document.body.querySelectorAll('div')).filter((element) => {
      const tabIndex = element.getAttribute('tabindex')?.trim() ?? '';
      return (
        element.hasAttribute('onclick') ||
        interactiveRole.test(element.getAttribute('role') ?? '') ||
        (/^[+-]?\d+$/.test(tabIndex) && Number(tabIndex) >= 0)
      );
    });
    expect(controls).toEqual([]);
  });

  it('gives every icon-only button an accessible name via ARIA', () => {
    renderShell('/stories');
    const buttons = screen.getAllByRole('button');
    const iconOnlyButtons = buttons.filter((button) => button.textContent?.trim() === '');

    expect(iconOnlyButtons.length).toBeGreaterThan(0);
    for (const button of iconOnlyButtons) {
      expect(button.hasAttribute('aria-label') || button.hasAttribute('aria-labelledby')).toBe(
        true
      );
      expect(button).toHaveAccessibleName();
    }
  });

  it('uses a fluid max-width on the main content area', () => {
    renderShell('/');
    const main = screen.getByRole('main');
    expect(main.className).toContain('w-full');
    expect(main.className).toContain('max-w-full');
    expect(main.className).not.toMatch(/max-w-\[\d+px\]/);
  });

  it('renders no fixed pixel width classes and wraps any wide table in overflow-x-auto', () => {
    renderShell(
      '/',
      <div className="overflow-x-auto">
        <table>
          <tbody>
            <tr>
              <td>cell</td>
            </tr>
          </tbody>
        </table>
      </div>
    );

    const fixedPixelWidth = /(^|\s)(?:w|min-w|max-w)-\[\d+px\]/;
    for (const element of document.body.querySelectorAll('*')) {
      expect(element.getAttribute('class') ?? '').not.toMatch(fixedPixelWidth);
    }
    for (const table of document.body.querySelectorAll('table')) {
      expect(table.closest('.overflow-x-auto')).not.toBeNull();
    }
  });

  it('renders a single AI Team group', async () => {
    renderShell('/');

    expect(await screen.findByRole('link', { name: 'AI Team' })).toBeTruthy();
    expect(screen.queryByText('Agent tools')).toBeNull();
  });

  it('links the AI Team group header to /agents', async () => {
    renderShell('/');

    expect((await screen.findByRole('link', { name: 'AI Team' })).getAttribute('href')).toBe(
      '/agents'
    );
  });

  it('renders AI Team as a single link without a section toggle', async () => {
    renderShell('/');

    expect(await screen.findByRole('link', { name: 'AI Team' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Toggle AI Team section' })).toBeNull();
  });

  it('does not list AI Team tools as sidebar sub-items', async () => {
    renderShell('/agents');

    expect(screen.queryByText('Code Analyst (Apollo)')).toBeNull();
  });

  it.each(['/agents', '/agents?tab=blog-writer'])(
    'marks AI Team current on %s and keeps Observability collapsed',
    (path) => {
      const sidebar = renderShell(path);

      expect(sidebar.getByRole('link', { name: 'AI Team' }).getAttribute('aria-current')).toBe(
        'page'
      );
      expect(
        sidebar.getByRole('button', { name: observabilityToggle }).getAttribute('aria-expanded')
      ).toBe('false');
      expect(sidebar.queryByRole('link', { name: 'Logs' })).toBeNull();
      expect(within(screen.getByRole('banner')).getByText('AI Team').textContent).toBe('AI Team');
    }
  );

  it('identifies Stories in the shell on a story detail route', () => {
    const sidebar = renderShell('/stories/COM-1124');
    const link = sidebar.getByRole('link', { name: 'Stories' });
    expect(link.getAttribute('href')).toBe('/stories/backlog');
    expect(link.getAttribute('aria-current')).toBe('location');
    expect(link.classList.contains('bg-primary/10')).toBe(true);
    expect(within(screen.getByRole('banner')).getByText('Stories').textContent).toBe('Stories');
    const breadcrumb = within(screen.getByRole('navigation', { name: 'Breadcrumb' }));
    expect(breadcrumb.getByText('Stories').getAttribute('aria-current')).toBe('page');
  });

  it('marks the Observability parent current and shows its inactive children', () => {
    const sidebar = renderShell('/observability');

    expect(sidebar.getByRole('link', { name: 'Observability' }).getAttribute('aria-current')).toBe(
      'page'
    );
    expect(
      sidebar.getByRole('button', { name: observabilityToggle }).getAttribute('aria-expanded')
    ).toBe('true');
    for (const { text, to } of OBSERVABILITY_HUB.children) {
      const link = sidebar.getByRole('link', { name: text });
      expect(link.getAttribute('href')).toBe(to);
      expect(link.hasAttribute('aria-current')).toBe(false);
    }
  });

  it.each(OBSERVABILITY_HUB.children)(
    'expands Observability and marks only $text current on $to',
    async ({ text, to }) => {
      const sidebar = renderShell(to);
      const toggle = sidebar.getByRole('button', { name: observabilityToggle });
      await waitFor(() => expect(toggle.getAttribute('aria-expanded')).toBe('true'));

      const current = sidebar.getByRole('link', { name: text });
      expect(current.getAttribute('href')).toBe(to);
      expect(sidebar.getAllByRole('link', { current: 'page' })).toEqual([current]);
      for (const link of sidebar.getAllByRole('link')) {
        if (link !== current) expect(link.hasAttribute('aria-current')).toBe(false);
      }

      const parent = sidebar.getByRole('link', { name: 'Observability' });
      expect(parent.classList.contains('bg-primary/10')).toBe(true);
      expect(parent.classList.contains('font-semibold')).toBe(true);
      expect(within(screen.getByRole('banner')).getByText(text).textContent).toBe(text);
    }
  );

  it('expands Observability when navigating from Overview to Logs', async () => {
    const sidebar = renderShell('/', <Link to="/logs">Go to Logs</Link>);
    const toggle = sidebar.getByRole('button', { name: observabilityToggle });
    expect(toggle.getAttribute('aria-expanded')).toBe('false');

    fireEvent.click(screen.getByRole('link', { name: 'Go to Logs' }));

    await waitFor(() => expect(toggle.getAttribute('aria-expanded')).toBe('true'));
    expect(sidebar.getByRole('link', { name: 'Logs', current: 'page' })).toBeTruthy();
  });

  it('opens and closes the mobile navigation', async () => {
    renderShell('/');

    fireEvent.click(await screen.findByRole('button', { name: /Open navigation/ }));
    fireEvent.click(screen.getByRole('button', { name: /Close navigation/ }));
  });

  it('opens the profile menu and signs out', async () => {
    const user = userEvent.setup();
    renderShell('/');

    const trigger = await screen.findByRole('button', {
      name: /Open profile menu for Account/,
    });
    await user.click(trigger);
    const menu = screen.getByRole('menu', { name: 'Profile menu' });
    expect(within(menu).getByRole('menuitem', { name: 'Messages' })).toHaveAttribute(
      'href',
      '/work/messages'
    );
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('menu', { name: 'Profile menu' })).toBeNull();
    expect(trigger).toHaveFocus();

    await user.click(trigger);
    await user.pointer({ keys: '[MouseLeft]', target: document.body });
    expect(screen.queryByRole('menu', { name: 'Profile menu' })).toBeNull();

    await user.click(trigger);
    await user.click(screen.getByRole('menuitem', { name: 'Sign out' }));

    expect(signOutMock).toHaveBeenCalled();
    expect(screen.queryByRole('menu', { name: 'Profile menu' })).toBeNull();
  });

  it('keeps the shell usable on profile load failure and retries', async () => {
    vi.mocked(getScopeProfileState).mockRejectedValueOnce(new Error('unavailable'));
    const user = userEvent.setup();
    renderShell('/');

    const alert = (await screen.findByText('Could not load scope profiles.')).closest(
      '[role="alert"]'
    );
    if (!(alert instanceof HTMLElement)) throw new Error('Expected a profile load alert');
    expect(alert).toHaveTextContent('Could not load scope profiles. Using the default profile.');
    expect(screen.getByRole('main')).toHaveTextContent('child');
    expect(screen.getByRole('navigation', { name: 'Sections' })).toBeVisible();
    expect(screen.getByText('Active: Admin')).toBeVisible();
    const select = screen.getByRole('combobox', { name: 'Product profile' });
    expect(select).toBeDisabled();
    expect(select).toHaveTextContent('Admin');
    await user.click(select);
    expect(screen.queryByRole('option')).toBeNull();

    await user.click(within(alert).getByRole('button', { name: 'Retry' }));
    await waitFor(() => expect(select).toBeEnabled());
    await user.click(select);
    expect(await screen.findByRole('option', { name: 'Complete Automate' })).toBeVisible();
    await user.keyboard('{Escape}');
    expect(alert).not.toBeInTheDocument();
    expect(getScopeProfileState).toHaveBeenCalledTimes(2);
  });

  it('shows a fallback notice without hiding the page', async () => {
    renderShell('/?profile=ghost');

    const notice = await screen.findByText("Profile 'ghost' was not found; using Admin.");
    expect(notice).toHaveAttribute('role', 'status');
    expect(notice).toBeVisible();
    expect(screen.getByText('Active: Admin')).toBeVisible();
    expect(screen.getByRole('main')).toHaveTextContent('child');
  });

  it('renders loading and empty switcher states as disabled controls', async () => {
    const user = userEvent.setup();
    vi.mocked(getScopeProfileState).mockResolvedValueOnce({
      ...profileState,
      profiles: [],
      activeProfile: '',
    });
    renderShell('/');

    const select = screen.getByRole('combobox', { name: 'Product profile' });
    expect(select).toBeDisabled();
    expect(select).toHaveAttribute('aria-busy', 'true');
    expect(select).toHaveTextContent('Loading profiles…');
    expect(screen.getByText('Loading profiles…', { selector: 'span.text-muted' })).toBeVisible();
    expect(await screen.findByText('No profiles available.')).toBeVisible();
    expect(select).toBeDisabled();
    expect(select).toHaveAttribute('aria-busy', 'false');
    expect(select).toHaveTextContent('No profiles');
    await user.click(select);
    expect(screen.queryByRole('option')).toBeNull();
  });
});

function CurrentSearch() {
  return <div data-testid="search">{useLocation().search}</div>;
}

describe('ActiveProfileSwitcher', () => {
  it('is tabbable and announces selection while persisting it', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/?tab=Scope']}>
        <ActiveProfileProvider>
          <ActiveProfileSwitcher />
          <CurrentSearch />
        </ActiveProfileProvider>
      </MemoryRouter>
    );

    expect(await screen.findByText('Active: Admin')).toBeVisible();
    const select = screen.getByRole('combobox', { name: 'Product profile' });
    expect(select.className).toMatch(/min-h-11/);
    expect(select.className).toMatch(/focus-visible:outline/);
    expect(select).toHaveTextContent('Admin');
    await user.tab();
    expect(select).toHaveFocus();
    await user.click(select);
    expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual([
      'Admin',
      'Complete Automate',
      'Vimal Menon',
    ]);
    expect(screen.getByRole('option', { name: 'Admin', selected: true })).toBeVisible();
    await user.click(screen.getByRole('option', { name: 'Complete Automate' }));

    expect(select).toHaveTextContent('Complete Automate');
    expect(screen.getByText('Active: Complete Automate')).toBeVisible();
    expect(screen.getByRole('status')).toHaveTextContent(
      'Active profile changed to Complete Automate.'
    );
    expect(screen.getByTestId('search')).toHaveTextContent('?tab=Scope&profile=completeautomate');
    expect(localStorage.getItem(ACTIVE_PROFILE_STORAGE_KEY)).toBe('completeautomate');
  });
});
