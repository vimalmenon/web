import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { StrictMode } from 'react';
import { Link, MemoryRouter, Route, Routes, useLocation, useSearchParams } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ACTIVE_PROFILE_STORAGE_KEY,
  ActiveProfileProvider,
  readStoredProfile,
  resolveActiveProfile,
  storeProfile,
  useActiveProfile,
} from './activeProfile';
import { getScopeProfileState, type ScopeProfileState } from './oracle';

vi.mock('./oracle', () => ({ getScopeProfileState: vi.fn() }));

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

function ProfileProbe({ id }: { id: string }) {
  const { profiles, activeProfile } = useActiveProfile();
  return (
    <div data-testid={id}>{`${activeProfile}:${profiles.map(({ name }) => name).join(',')}`}</div>
  );
}

function Harness() {
  const {
    activeProfile,
    serverActiveProfile,
    loading,
    error,
    fallbackNotice,
    setActiveProfile,
    reload,
  } = useActiveProfile();
  const [search, setSearch] = useSearchParams();
  const { hash } = useLocation();
  return (
    <>
      <div data-testid="active">{activeProfile}</div>
      <div data-testid="server">{serverActiveProfile}</div>
      <div data-testid="search">{search.toString()}</div>
      <div data-testid="hash">{hash}</div>
      {loading && <p>Loading</p>}
      {error && <p role="alert">{error}</p>}
      {fallbackNotice && <p role="status">{fallbackNotice}</p>}
      <button onClick={() => setActiveProfile(' completeautomate ')}>
        Select Complete Automate
      </button>
      <button onClick={() => setActiveProfile('ghost')}>Select unknown</button>
      <button onClick={() => setActiveProfile(activeProfile)}>Reselect current</button>
      <button onClick={() => setSearch({ profile: 'vimalmenon' })}>Use explicit URL</button>
      <button onClick={() => void reload()}>Reload</button>
      <ProfileProbe id="shared" />
      <Routes>
        <Route path="/oracle" element={<Link to="/other?tab=Other#target">Other route</Link>} />
        <Route path="/other" element={<ProfileProbe id="other" />} />
      </Routes>
    </>
  );
}

function renderProfile(path = '/oracle') {
  render(
    <StrictMode>
      <MemoryRouter initialEntries={[path]}>
        <ActiveProfileProvider>
          <Harness />
        </ActiveProfileProvider>
      </MemoryRouter>
    </StrictMode>
  );
}

function expectSelection(profile: string, tab = 'Scope') {
  expect(screen.getByTestId('active').textContent).toBe(profile);
  const search = new URLSearchParams(screen.getByTestId('search').textContent ?? '');
  expect(search.get('profile')).toBe(profile);
  expect(search.get('tab')).toBe(tab);
  expect(localStorage.getItem(ACTIVE_PROFILE_STORAGE_KEY)).toBe(profile);
}

beforeEach(() => {
  localStorage.clear();
  vi.mocked(getScopeProfileState).mockReset().mockResolvedValue(profileState);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('resolveActiveProfile', () => {
  it('ignores blank values, trims selection, and uses the first profile if server selection is missing', () => {
    const { profiles } = profileState;
    expect(resolveActiveProfile(profiles, 'missing', '  ', ' vimalmenon ')).toEqual({
      profile: 'vimalmenon',
      notice: null,
      source: 'localStorage',
    });
    expect(resolveActiveProfile(profiles, 'missing', null, ' ')).toEqual({
      profile: 'admin',
      notice: null,
      source: 'server',
    });
    expect(resolveActiveProfile(profiles, 'admin', ' completeautomate ', 'admin')).toEqual({
      profile: 'completeautomate',
      notice: null,
      source: 'url',
    });
    expect(resolveActiveProfile([], 'admin', 'ghost', 'admin')).toEqual({
      profile: '',
      notice: null,
      source: 'empty',
    });
  });

  it('uses the fallback name when its label is blank', () => {
    expect(
      resolveActiveProfile([{ ...profileState.profiles[0], label: '' }], 'missing', 'ghost', null)
    ).toEqual({
      profile: 'admin',
      notice: "Profile 'ghost' was not found; using admin (admin).",
      source: 'fallback',
    });
  });
});

describe('profile storage', () => {
  it('trims names and ignores unavailable storage', () => {
    storeProfile(' admin ');
    expect(localStorage.getItem(ACTIVE_PROFILE_STORAGE_KEY)).toBe('admin');
    localStorage.setItem(ACTIVE_PROFILE_STORAGE_KEY, ' vimalmenon ');
    expect(readStoredProfile()).toBe('vimalmenon');

    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('disabled');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('disabled');
    });
    expect(readStoredProfile()).toBeNull();
    expect(() => storeProfile('admin')).not.toThrow();
  });
});

describe('ActiveProfileProvider', () => {
  it.each([
    {
      url: 'completeautomate',
      stored: 'vimalmenon',
      server: 'admin',
      expected: 'completeautomate',
    },
    { url: '', stored: 'vimalmenon', server: 'admin', expected: 'vimalmenon' },
    { url: '', stored: '', server: 'completeautomate', expected: 'completeautomate' },
  ])(
    'resolves "$expected" from URL "$url", storage "$stored", server "$server"',
    async ({ url, stored, server, expected }) => {
      if (stored) localStorage.setItem(ACTIVE_PROFILE_STORAGE_KEY, stored);
      vi.mocked(getScopeProfileState).mockResolvedValue({ ...profileState, activeProfile: server });
      renderProfile(`/oracle?tab=Scope${url ? `&profile=${url}` : ''}`);

      await waitFor(() => expectSelection(expected));
      expect(screen.getByTestId('server')).toHaveTextContent(server);
      expect(screen.queryByRole('status')).not.toBeInTheDocument();
    }
  );

  it.each([
    { url: '&profile=ghost', stored: 'vimalmenon' },
    { url: '', stored: 'ghost' },
  ])(
    'falls back for invalid preference (URL "$url", storage "$stored")',
    async ({ url, stored }) => {
      localStorage.setItem(ACTIVE_PROFILE_STORAGE_KEY, stored);
      renderProfile(`/oracle?tab=Scope${url}`);

      await waitFor(() => expectSelection('admin'));
      expect(screen.getByRole('status')).toHaveTextContent(
        "Profile 'ghost' was not found; using Admin (admin)."
      );
      fireEvent.click(screen.getByRole('button', { name: 'Use explicit URL' }));
      await waitFor(() => expect(screen.getByTestId('active')).toHaveTextContent('vimalmenon'));
      expect(screen.queryByRole('status')).not.toBeInTheDocument();
    }
  );

  it('falls back when a reload removes the selected profile', async () => {
    renderProfile('/oracle?tab=Scope&profile=completeautomate');
    await waitFor(() => expectSelection('completeautomate'));

    vi.mocked(getScopeProfileState).mockResolvedValueOnce({
      ...profileState,
      activeProfile: 'completeautomate',
      profiles: profileState.profiles.filter(({ name }) => name !== 'completeautomate'),
    });
    fireEvent.click(screen.getByRole('button', { name: 'Reload' }));
    await waitFor(() => expectSelection('admin'));
    expect(screen.getByTestId('server')).toHaveTextContent('admin');
    expect(screen.getByRole('status')).toHaveTextContent(
      "Profile 'completeautomate' was not found; using Admin (admin)."
    );
    fireEvent.click(screen.getByRole('button', { name: 'Reselect current' }));
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('shares one fetch in StrictMode and persists valid setters across route changes', async () => {
    renderProfile('/oracle?tab=Scope');
    await waitFor(() => expectSelection('admin'));

    fireEvent.click(screen.getByRole('button', { name: 'Select Complete Automate' }));
    await waitFor(() => expectSelection('completeautomate'));
    fireEvent.click(screen.getByRole('button', { name: 'Select unknown' }));
    expectSelection('completeautomate');

    fireEvent.click(screen.getByRole('link', { name: 'Other route' }));
    await waitFor(() => expectSelection('completeautomate', 'Other'));
    expect(screen.getByTestId('hash')).toHaveTextContent('#target');
    const expected = `completeautomate:${profileState.profiles.map(({ name }) => name).join(',')}`;
    expect(screen.getByTestId('shared').textContent).toBe(expected);
    expect(screen.getByTestId('other').textContent).toBe(expected);
    expect(getScopeProfileState).toHaveBeenCalledTimes(1);
  });

  it('loads asynchronously and leaves URL and storage untouched for an empty result', async () => {
    let finish!: (state: ScopeProfileState) => void;
    vi.mocked(getScopeProfileState).mockReturnValueOnce(
      new Promise((resolve) => {
        finish = resolve;
      })
    );
    renderProfile('/oracle?tab=Scope&profile=ghost');
    expect(screen.getByText('Loading')).toBeVisible();

    await act(async () => finish({ ...profileState, profiles: [], activeProfile: '' }));
    expect(screen.queryByText('Loading')).not.toBeInTheDocument();
    expect(screen.getByTestId('active')).toBeEmptyDOMElement();
    expect(screen.getByTestId('search')).toHaveTextContent('tab=Scope&profile=ghost');
    expect(localStorage.getItem(ACTIVE_PROFILE_STORAGE_KEY)).toBeNull();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('exposes Admin without persisting it on failure and recovers on reload', async () => {
    vi.mocked(getScopeProfileState).mockRejectedValueOnce(new Error('unavailable'));
    renderProfile('/oracle?tab=Scope&profile=completeautomate');

    expect(await screen.findByRole('alert')).toHaveTextContent('Could not load scope profiles.');
    expect(screen.getByTestId('shared')).toHaveTextContent(/^admin:$/);
    expect(screen.queryByText('Loading')).not.toBeInTheDocument();
    expect(localStorage.getItem(ACTIVE_PROFILE_STORAGE_KEY)).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Reload' }));
    await waitFor(() => expectSelection('completeautomate'));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(getScopeProfileState).toHaveBeenCalledTimes(2);
  });
});
