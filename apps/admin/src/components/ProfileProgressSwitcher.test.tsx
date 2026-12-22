import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest';
import { ActiveProfileProvider, useActiveProfile } from '../lib/activeProfile';
import {
  getProfileProgressFeed,
  getScopeProfileState,
  recordProfileProgressFeed,
  type ProfileProgressFeedItem,
  type ProfileProgressFeedResponse,
  type ScopeProfileState,
} from '../lib/oracle';
import { ActiveProfileSwitcher } from './AppShell';
import ProfileProgressPanel from './ProfileProgressPanel';

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({ error: null, signOut: vi.fn() }),
}));

vi.mock('../auth/cognito', () => ({
  getCognitoEmail: vi.fn().mockResolvedValue(''),
}));

vi.mock('../lib/helios', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../lib/helios')>()),
  getWikiArticle: vi.fn().mockResolvedValue({ title: '' }),
}));

vi.mock('../lib/oracle', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../lib/oracle')>()),
  askProfileProgress: vi.fn(),
  getProfileProgressFeed: vi.fn(),
  getScopeProfileState: vi.fn(),
  recordProfileProgressFeed: vi.fn(),
}));

const profileState: ScopeProfileState = {
  profiles: [
    { name: 'admin', label: 'Admin' },
    { name: 'completeautomate', label: 'Complete Automate' },
  ].map((profile) => ({
    ...profile,
    scope_text: '',
    in_scope: [],
    out_of_scope: [],
    created_at: null,
    updated_at: null,
  })),
  activeProfile: 'completeautomate',
  allocations: { admin: 20, vimalmenon: 30, completeautomate: 50 },
};

const storyUrl = 'https://linear.app/team/issue/COM-1';
const citationUrl = `https://github.com/example/web/commit/${'a'.repeat(160)}`;
const adminFeed: ProfileProgressFeedItem = {
  profile: 'admin',
  generated_at: '2026-12-22T00:00:00Z',
  rollup_available: true,
  rollup_stale: false,
  counts: { done: 1, total: 3, features: [{ feature: 'Admin reporting', done: 1, total: 3 }] },
  moved: [{ identifier: 'COM-1', title: 'Ship reporting', state: 'Done', url: storyUrl }],
  blocked: [],
  next: [],
  summary: 'Admin reporting shipped.',
  citations: [{ kind: 'pr', url: citationUrl }],
};
const automateFeed: ProfileProgressFeedItem = {
  ...adminFeed,
  profile: 'completeautomate',
  counts: { done: 2, total: 5, features: [{ feature: 'Automations', done: 2, total: 5 }] },
  summary: 'Automation work moved forward.',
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
  vi.resetAllMocks();
  vi.mocked(getScopeProfileState).mockResolvedValue(profileState);
});

afterEach(cleanup);

function ScopedProgress() {
  const { activeProfile } = useActiveProfile();
  const { search } = useLocation();
  return (
    <>
      <div data-testid="search">{search}</div>
      {activeProfile && <ProfileProgressPanel profile={activeProfile} />}
    </>
  );
}

function renderProgress() {
  render(
    <MemoryRouter initialEntries={['/oracle?profile=admin']}>
      <ActiveProfileProvider>
        <ActiveProfileSwitcher />
        <ScopedProgress />
      </ActiveProfileProvider>
    </MemoryRouter>
  );
}

it('switches the scoped feature progress, announces the change, and updates the URL', async () => {
  const user = userEvent.setup();
  let resolveFeed: (value: ProfileProgressFeedResponse) => void = () => undefined;
  vi.mocked(getProfileProgressFeed).mockReturnValueOnce(
    new Promise((resolve) => {
      resolveFeed = resolve;
    })
  );
  vi.mocked(getProfileProgressFeed).mockResolvedValueOnce({
    items: [automateFeed],
    latest: automateFeed,
  });
  renderProgress();

  expect(await screen.findByRole('status', { name: 'Loading' })).toBeInTheDocument();
  expect(getProfileProgressFeed).toHaveBeenCalledWith('admin');
  await act(async () => resolveFeed({ items: [adminFeed], latest: adminFeed }));
  expect(screen.getByText('Admin reporting 1/3 done')).toBeVisible();
  const select = screen.getByRole('combobox', { name: 'Product profile' });
  expect(select).toHaveValue('admin');
  await user.selectOptions(select, 'completeautomate');

  await waitFor(() => expect(getProfileProgressFeed).toHaveBeenCalledWith('completeautomate'));
  expect(await screen.findByText('Automations 2/5 done')).toBeVisible();
  expect(screen.getByText('Showing Complete Automate')).toBeVisible();
  expect(screen.queryByText('Admin reporting 1/3 done')).not.toBeInTheDocument();
  const announcement = await screen.findByText('Active profile changed to Complete Automate.');
  expect(announcement).toHaveAttribute('role', 'status');
  expect(announcement).toHaveAttribute('aria-live', 'polite');
  expect(screen.getByTestId('search')).toHaveTextContent('?profile=completeautomate');
});

it('exposes feed states and gives progress links and controls visible focus and touch targets', async () => {
  const staleFeed: ProfileProgressFeedItem = {
    ...adminFeed,
    rollup_available: false,
    rollup_stale: true,
    counts: null,
  };
  vi.mocked(getProfileProgressFeed)
    .mockRejectedValueOnce(new Error('Feed unavailable'))
    .mockResolvedValueOnce({ items: [], latest: null });
  vi.mocked(recordProfileProgressFeed).mockResolvedValueOnce(staleFeed);
  renderProgress();

  const alert = await screen.findByRole('alert');
  expect(alert).toHaveTextContent('Feed unavailable');
  fireEvent.click(within(alert).getByRole('button', { name: 'Retry' }));
  expect(screen.getByRole('status', { name: 'Loading' })).toBeInTheDocument();
  const empty = await screen.findByText('No progress feed yet for admin.');
  expect(empty).toHaveAttribute('role', 'status');
  fireEvent.click(within(empty).getByRole('button', { name: 'Generate feed' }));
  expect(await screen.findByText('Rollup stale')).toBeVisible();
  expect(screen.getByText('Counts unavailable')).toBeVisible();

  const links = screen.getAllByRole('link');
  expect(links.map((link) => link.getAttribute('href'))).toEqual([storyUrl, citationUrl]);
  for (const link of links) {
    expect(link).toHaveClass(
      'min-h-11',
      'focus-visible:outline-primary',
      'min-w-0',
      'max-w-full',
      'break-words',
      'wrap-anywhere'
    );
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  }
  for (const control of [
    screen.getByRole('textbox', { name: 'Ask about progress' }),
    screen.getByRole('button', { name: 'Ask' }),
    screen.getByRole('button', { name: 'Refresh feed' }),
  ]) {
    expect(control).toHaveClass('min-h-11');
    expect(control.className).toMatch(/(?:^|\s)focus-visible:outline(?:-2)?(?:\s|$)/);
  }
});
