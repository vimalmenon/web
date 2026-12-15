import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import OraclePage from './OraclePage';
import {
  activateProfile,
  cloneProfile,
  getScopeQuota,
  getKnowledge,
  getOracleFocus,
  listGuidelines,
  listProfiles,
  listProposals,
  listQuestions,
} from '../lib/oracle';

vi.mock('../lib/oracle', () => ({
  answerQuestion: vi.fn(),
  approveProposal: vi.fn(),
  askQuestion: vi.fn(),
  cloneProfile: vi.fn(),
  createProfile: vi.fn(),
  deleteGuideline: vi.fn(),
  digestOracle: vi.fn(),
  focusOracle: vi.fn(),
  getGapReport: vi.fn(),
  getKnowledge: vi.fn(),
  getOracleFocus: vi.fn(),
  getScopeQuota: vi.fn(),
  listGuidelines: vi.fn(),
  listProfiles: vi.fn(),
  listProposals: vi.fn(),
  listQuestions: vi.fn(),
  proposeImprovements: vi.fn(),
  queryOracle: vi.fn(),
  rejectProposal: vi.fn(),
  updateProfile: vi.fn(),
  upsertGuideline: vi.fn(),
  activateProfile: vi.fn(),
}));

vi.mock('../lib/helios', () => ({ createStory: vi.fn() }));
vi.mock('../components/FocusManagement', () => ({ default: () => null }));
vi.mock('../components/OracleScopeEditor', () => ({ default: () => null }));
vi.mock('../components/ScopeSandbox', () => ({ default: () => null }));
vi.mock('../components/ScopeChangeFeed', () => ({ default: () => null }));
vi.mock('../context/AuthContext', () => ({ useAuth: () => ({ isAdmin: true }) }));
vi.mock('../components/ScopeAllocationEditor', () => ({ default: () => null }));
vi.mock('../components/ScopeAllocationProposals', () => ({ default: () => null }));

const PROFILES = [
  {
    name: 'admin',
    label: 'Admin',
    scope_text: '',
    in_scope: [],
    out_of_scope: [],
    created_at: null,
    updated_at: null,
  },
  {
    name: 'completeautomate',
    label: 'Complete Automate',
    scope_text: '',
    in_scope: [],
    out_of_scope: [],
    created_at: null,
    updated_at: null,
  },
  {
    name: 'vimalmenon',
    label: 'Vimal Menon',
    scope_text: '',
    in_scope: [],
    out_of_scope: [],
    created_at: null,
    updated_at: null,
  },
];

const listProfilesDefault = {
  items: PROFILES,
  active_profile: 'admin',
  allocations: { admin: 20, vimalmenon: 30, completeautomate: 50 },
};

const quotaDefault = {
  window_days: 30,
  tolerance_pct: 10,
  total_stories: 10,
  profiles: [
    {
      name: 'admin',
      target_pct: 20,
      actual_pct: 31,
      actual_count: 3,
      delta_pct: 11,
      on_target: false,
    },
    {
      name: 'vimalmenon',
      target_pct: 30,
      actual_pct: 20,
      actual_count: 2,
      delta_pct: -10,
      on_target: false,
    },
    {
      name: 'completeautomate',
      target_pct: 50,
      actual_pct: 50,
      actual_count: 5,
      delta_pct: 0,
      on_target: true,
    },
  ],
  untagged_count: 1,
  untagged_pct: 10,
};

afterEach(cleanup);

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(listGuidelines).mockResolvedValue([]);
  vi.mocked(getOracleFocus).mockResolvedValue({
    focus: 'Test focus',
    top_guidelines: [],
    recent_decisions: [],
    focused: [],
    defocused: [],
  });
  vi.mocked(listProposals).mockResolvedValue([]);
  vi.mocked(listQuestions).mockResolvedValue([]);
  vi.mocked(getKnowledge).mockResolvedValue({ content: '', updated_at: null });
  vi.mocked(listProfiles).mockResolvedValue(listProfilesDefault);
  vi.mocked(getScopeQuota).mockResolvedValue(quotaDefault);
});

describe('OraclePage scope profile switcher', () => {
  it('renders all three profiles with the active one marked', async () => {
    render(
      <MemoryRouter>
        <OraclePage />
      </MemoryRouter>
    );
    fireEvent.click(screen.getByRole('tab', { name: 'Scope' }));

    expect(await screen.findByRole('button', { name: /Admin/ })).toBeTruthy();
    expect(screen.getAllByText('Admin').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Complete Automate').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Vimal Menon').length).toBeGreaterThan(0);
    expect(screen.getByRole('button', { name: /Admin/ }).getAttribute('aria-current')).toBe('true');
    expect(
      screen.getByRole('button', { name: /Complete Automate/ }).getAttribute('aria-current')
    ).not.toBe('true');
    expect(screen.getAllByText('Active').length).toBe(1);
  });

  it('renders allocation targets, actuals, and status flags', async () => {
    render(
      <MemoryRouter>
        <OraclePage />
      </MemoryRouter>
    );
    fireEvent.click(screen.getByRole('tab', { name: 'Scope' }));

    expect(await screen.findByText('Allocation quota (last 30 days)')).toBeTruthy();
    expect(screen.getByText('Target 20% · Actual 31% · 3 stories')).toBeTruthy();
    expect(screen.getByText('Target 30% · Actual 20% · 2 stories')).toBeTruthy();
    expect(screen.getByText('Target 50% · Actual 50% · 5 stories')).toBeTruthy();
    expect(screen.getAllByText('Off target')).toHaveLength(1);
    expect(screen.getAllByText('On target')).toHaveLength(2);
    expect(screen.getByText('Untagged 10% (1 story)')).toBeTruthy();
  });

  it('keeps the profile switcher when quota loading fails', async () => {
    vi.mocked(getScopeQuota).mockRejectedValue(new Error('quota unavailable'));

    render(
      <MemoryRouter>
        <OraclePage />
      </MemoryRouter>
    );
    fireEvent.click(screen.getByRole('tab', { name: 'Scope' }));

    expect(await screen.findByRole('button', { name: /Admin/ })).toBeTruthy();
    expect(screen.getByText('Actual allocation share is unavailable right now.')).toBeTruthy();
  });

  it('activating a different profile refreshes the active indicator', async () => {
    vi.mocked(activateProfile).mockResolvedValue({
      active_profile: 'completeautomate',
      scope_version: 2,
      profile: PROFILES[1],
    });
    vi.mocked(listProfiles).mockResolvedValue({
      items: PROFILES,
      active_profile: 'completeautomate',
      allocations: { admin: 20, vimalmenon: 30, completeautomate: 50 },
    });

    render(
      <MemoryRouter>
        <OraclePage />
      </MemoryRouter>
    );
    fireEvent.click(screen.getByRole('tab', { name: 'Scope' }));

    await screen.findByRole('button', { name: /Admin/ });
    fireEvent.click(screen.getByRole('button', { name: /Complete Automate/ }));

    expect(activateProfile).toHaveBeenCalledWith('completeautomate');
    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: /Complete Automate/ }).getAttribute('aria-current')
      ).toBe('true');
    });
    expect(screen.getByRole('button', { name: /Admin/ }).getAttribute('aria-current')).not.toBe(
      'true'
    );
  });

  it('a failed activation shows an error and keeps the previous active profile', async () => {
    vi.mocked(activateProfile).mockRejectedValue(
      new Error('Failed to activate scope profile: 502')
    );

    render(
      <MemoryRouter>
        <OraclePage />
      </MemoryRouter>
    );
    fireEvent.click(screen.getByRole('tab', { name: 'Scope' }));

    await screen.findByRole('button', { name: /Admin/ });
    fireEvent.click(screen.getByRole('button', { name: /Vimal Menon/ }));

    expect(await screen.findByText('Could not activate the scope profile.')).toBeTruthy();
    expect(screen.getByRole('button', { name: /Admin/ }).getAttribute('aria-current')).toBe('true');
    expect(
      screen.getByRole('button', { name: /Vimal Menon/ }).getAttribute('aria-current')
    ).not.toBe('true');
  });

  it('empty state', async () => {
    vi.mocked(listProfiles).mockResolvedValue({
      items: [],
      active_profile: '',
      allocations: { admin: 20, vimalmenon: 30, completeautomate: 50 },
    });

    render(
      <MemoryRouter>
        <OraclePage />
      </MemoryRouter>
    );
    fireEvent.click(screen.getByRole('tab', { name: 'Scope' }));

    expect(await screen.findByText('No scope profiles yet.')).toBeTruthy();
  });

  it('load error state', async () => {
    vi.mocked(listProfiles).mockRejectedValue(new Error('Failed to load scope profiles: 502'));

    render(
      <MemoryRouter>
        <OraclePage />
      </MemoryRouter>
    );
    fireEvent.click(screen.getByRole('tab', { name: 'Scope' }));

    expect(await screen.findByText('Could not load scope profiles.')).toBeTruthy();
  });

  it('clones a profile from the Clone action and refreshes the switcher', async () => {
    vi.mocked(cloneProfile).mockResolvedValue({
      name: 'admin-copy',
      label: '',
      scope_text: '',
      in_scope: [],
      out_of_scope: [],
      created_at: null,
      updated_at: null,
    });

    render(
      <MemoryRouter>
        <OraclePage />
      </MemoryRouter>
    );
    fireEvent.click(screen.getByRole('tab', { name: 'Scope' }));

    await screen.findByRole('button', { name: /Admin/ });
    fireEvent.click(screen.getByRole('button', { name: 'Clone admin' }));

    expect(await screen.findByText(/Cloned from: Admin/)).toBeTruthy();

    fireEvent.change(screen.getByRole('textbox', { name: 'Profile name' }), {
      target: { value: 'admin-copy' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Clone profile' }));

    await waitFor(() => expect(cloneProfile).toHaveBeenCalledWith('admin', { name: 'admin-copy' }));
  });

  it('opens the create editor from the New profile action', async () => {
    render(
      <MemoryRouter>
        <OraclePage />
      </MemoryRouter>
    );
    fireEvent.click(screen.getByRole('tab', { name: 'Scope' }));

    await screen.findByRole('button', { name: /Admin/ });
    fireEvent.click(screen.getByRole('button', { name: 'New profile' }));

    expect(screen.getByRole('dialog', { name: 'New scope profile' })).toBeTruthy();
  });

  it('opens the edit editor prefilled for a profile', async () => {
    render(
      <MemoryRouter>
        <OraclePage />
      </MemoryRouter>
    );
    fireEvent.click(screen.getByRole('tab', { name: 'Scope' }));

    await screen.findByRole('button', { name: /Admin/ });
    fireEvent.click(screen.getByRole('button', { name: 'Edit admin' }));

    expect(screen.getByRole('dialog', { name: 'Edit Admin' })).toBeTruthy();
    expect((screen.getByRole('textbox', { name: 'Profile label' }) as HTMLInputElement).value).toBe(
      'Admin'
    );
  });
});
