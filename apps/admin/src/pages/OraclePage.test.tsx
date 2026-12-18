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
  getProfilesDrift,
  getProfileTimeline,
  listGuidelines,
  listProfiles,
  listProposals,
  listQuestions,
  previewProfileActivation,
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
  getProfilesDrift: vi.fn(),
  getProfileTimeline: vi.fn(),
  getScopeQuota: vi.fn(),
  listGuidelines: vi.fn(),
  listProfiles: vi.fn(),
  listProposals: vi.fn(),
  listQuestions: vi.fn(),
  previewProfileActivation: vi.fn(),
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
vi.mock('../components/ScopeChangeRequestsPanel', () => ({ default: () => null }));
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
  vi.mocked(getProfilesDrift).mockResolvedValue({
    profiles: [],
    total_classified_stories: 0,
    error: null,
  });
  vi.mocked(getScopeQuota).mockResolvedValue(quotaDefault);
  vi.mocked(getProfileTimeline).mockResolvedValue({
    profile: 'admin',
    audit_url: '/api/v1/oracle/scope/audit',
    items: [
      {
        id: 'p1',
        profile: 'admin',
        action: 'edit',
        kind: 'edit',
        actor: 'owner',
        timestamp: '2026-12-14T10:00:00Z',
        summary: 'Profile scope edited',
        reason: '',
        from_version: 0,
        to_version: 0,
        scope_text_changed: false,
        audit_ref: null,
      },
      {
        id: 's1',
        profile: 'admin',
        action: 'activate',
        kind: 'activation',
        actor: 'activate:admin',
        timestamp: '2026-12-15T10:00:00Z',
        summary: 'Activated profile (scope v1 → v2)',
        reason: '',
        from_version: 1,
        to_version: 2,
        scope_text_changed: true,
        audit_ref: 'audit-1',
      },
    ],
  });
  vi.mocked(previewProfileActivation).mockImplementation(async (name: string) => ({
    profile: name,
    label: PROFILES.find((profile) => profile.name === name)?.label ?? name,
    requires_confirmation: name !== 'admin',
    already_active: false,
    current_version: 2,
    current_scope: {
      scope_text: 'Current scope',
      in_scope: ['admin console'],
      out_of_scope: ['finance'],
    },
    proposed_scope: {
      scope_text: `${name} scope`,
      in_scope: [`${name} work`],
      out_of_scope: ['finance'],
    },
    diff: {
      changed: true,
      scope_text_changed: true,
      scope_text_unified: `-Current scope\n+${name} scope`,
      in_scope_added: [`${name} work`],
      in_scope_removed: ['admin console'],
      out_of_scope_added: [],
      out_of_scope_removed: [],
    },
    diff_hash: `hash-${name}`,
  }));
});

describe('OraclePage scope profile switcher', () => {
  it('renders all three profiles with the active one marked', async () => {
    render(
      <MemoryRouter>
        <OraclePage />
      </MemoryRouter>
    );
    expect(screen.getByAltText('Oracle portrait').getAttribute('src')).toBe('/avatars/oracle.jpg');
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

  it('renders a scope drift badge for drifted profiles', async () => {
    vi.mocked(getProfilesDrift).mockResolvedValue({
      profiles: [
        {
          name: 'completeautomate',
          label: 'Complete Automate',
          drifted: true,
          dormant_features: [],
          out_of_scope_stories: [],
        },
      ],
      total_classified_stories: 0,
      error: null,
    });

    render(
      <MemoryRouter>
        <OraclePage />
      </MemoryRouter>
    );
    fireEvent.click(screen.getByRole('tab', { name: 'Scope' }));

    await waitFor(() => {
      expect(screen.getAllByText('Scope drift').length).toBeGreaterThan(0);
    });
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

  it('requires confirmation before activating a different profile', async () => {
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

    expect(previewProfileActivation).toHaveBeenCalledWith('completeautomate');
    expect(activateProfile).not.toHaveBeenCalled();
    expect(await screen.findByRole('button', { name: 'Confirm activation' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Confirm activation' }));

    expect(activateProfile).toHaveBeenCalledWith('completeautomate', {
      confirm: true,
      diff_hash: 'hash-completeautomate',
    });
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

    expect(await screen.findByRole('button', { name: 'Confirm activation' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Confirm activation' }));
    expect(await screen.findByText('Could not activate the scope profile.')).toBeTruthy();
    expect(activateProfile).toHaveBeenCalledWith('vimalmenon', {
      confirm: true,
      diff_hash: 'hash-vimalmenon',
    });
    expect(screen.getByRole('button', { name: /Admin/ }).getAttribute('aria-current')).toBe('true');
    expect(
      screen.getByRole('button', { name: /Vimal Menon/ }).getAttribute('aria-current')
    ).not.toBe('true');
  });

  it('activates admin immediately without loading a preview', async () => {
    vi.mocked(listProfiles).mockResolvedValue({
      ...listProfilesDefault,
      active_profile: 'completeautomate',
    });

    render(
      <MemoryRouter>
        <OraclePage />
      </MemoryRouter>
    );
    fireEvent.click(screen.getByRole('tab', { name: 'Scope' }));

    await screen.findByRole('button', { name: /Admin/ });
    fireEvent.click(screen.getByRole('button', { name: /Admin/ }));

    await waitFor(() => expect(activateProfile).toHaveBeenCalledWith('admin'));
    expect(previewProfileActivation).not.toHaveBeenCalled();
  });

  it('shows a preview fetch error without activating', async () => {
    vi.mocked(previewProfileActivation).mockRejectedValue(new Error('preview unavailable'));

    render(
      <MemoryRouter>
        <OraclePage />
      </MemoryRouter>
    );
    fireEvent.click(screen.getByRole('tab', { name: 'Scope' }));

    await screen.findByRole('button', { name: /Admin/ });
    fireEvent.click(screen.getByRole('button', { name: /Vimal Menon/ }));

    expect(await screen.findByText('Could not load the scope change diff.')).toBeTruthy();
    expect(activateProfile).not.toHaveBeenCalled();
  });

  it('cancels a pending activation preview', async () => {
    render(
      <MemoryRouter>
        <OraclePage />
      </MemoryRouter>
    );
    fireEvent.click(screen.getByRole('tab', { name: 'Scope' }));

    await screen.findByRole('button', { name: /Admin/ });
    fireEvent.click(screen.getByRole('button', { name: /Complete Automate/ }));
    expect(await screen.findByRole('button', { name: 'Confirm activation' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Confirm activation' })).toBeNull()
    );
  });

  it('updates the inline preview when confirmation is stale', async () => {
    const preview = await vi.mocked(previewProfileActivation)('completeautomate');
    vi.mocked(activateProfile).mockRejectedValue(
      Object.assign(
        new Error(
          'scope or profile changed since preview; review the updated diff and confirm again'
        ),
        {
          preview: {
            ...preview,
            diff_hash: 'hash-new',
            proposed_scope: {
              scope_text: 'updated scope',
              in_scope: ['updated work'],
              out_of_scope: ['finance'],
            },
            diff: { ...preview.diff, in_scope_added: ['updated work'] },
          },
          stale: true,
        }
      )
    );

    render(
      <MemoryRouter>
        <OraclePage />
      </MemoryRouter>
    );
    fireEvent.click(screen.getByRole('tab', { name: 'Scope' }));

    await screen.findByRole('button', { name: /Admin/ });
    fireEvent.click(screen.getByRole('button', { name: /Complete Automate/ }));
    fireEvent.click(await screen.findByRole('button', { name: 'Confirm activation' }));

    expect(
      await screen.findByText(
        'scope or profile changed since preview; review the updated diff and confirm again'
      )
    ).toBeTruthy();
    expect(screen.getByText('updated scope')).toBeTruthy();
    expect(screen.getByText('+1 in scope')).toBeTruthy();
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

  it('opens and closes inline profile history', async () => {
    render(
      <MemoryRouter>
        <OraclePage />
      </MemoryRouter>
    );
    fireEvent.click(screen.getByRole('tab', { name: 'Scope' }));

    await screen.findByRole('button', { name: /Admin/ });
    fireEvent.click(screen.getByRole('button', { name: 'History admin' }));

    expect(await screen.findByText('Change history — Admin')).toBeTruthy();
    expect(screen.getByText('Profile scope edited')).toBeTruthy();
    expect(screen.getByText('Activated profile (scope v1 → v2)')).toBeTruthy();
    expect(screen.getByText('activate:admin')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'View audit log' }).getAttribute('href')).toBe(
      '#scope-audit-log'
    );
    expect(document.getElementById('scope-audit-log')).toBeTruthy();
    expect(getProfileTimeline).toHaveBeenCalledWith('admin');

    fireEvent.click(screen.getByRole('button', { name: 'Close history' }));
    expect(screen.queryByText('Change history — Admin')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'History admin' }));
    expect(await screen.findByText('Change history — Admin')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'History admin' }));
    expect(screen.queryByText('Change history — Admin')).toBeNull();
  });

  it('renders scope profile usage telemetry', async () => {
    vi.mocked(listProfiles).mockResolvedValue({
      items: [
        {
          name: 'admin',
          label: 'Admin',
          scope_text: '',
          in_scope: [],
          out_of_scope: [],
          created_at: null,
          updated_at: null,
          oracle_query_count: 3,
          po_pick_count: 1,
          last_applied_at: '2026-12-15T10:00:00.000Z',
          last_applied_by: 'vimal',
        },
        {
          name: 'fresh',
          label: 'Fresh',
          scope_text: '',
          in_scope: [],
          out_of_scope: [],
          created_at: null,
          updated_at: null,
        },
        {
          name: 'legacy',
          label: 'Legacy',
          scope_text: '',
          in_scope: [],
          out_of_scope: [],
          created_at: null,
          updated_at: null,
          last_applied_at: '2020-01-01T00:00:00.000Z',
          oracle_query_count: 1,
          po_pick_count: 0,
        },
      ],
      active_profile: 'admin',
      allocations: { admin: 20, vimalmenon: 30, completeautomate: 50 },
    });

    render(
      <MemoryRouter>
        <OraclePage />
      </MemoryRouter>
    );
    fireEvent.click(screen.getByRole('tab', { name: 'Scope' }));

    await screen.findByRole('button', { name: /Admin/ });
    expect(screen.getAllByText(/3 Oracle queries/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/PO picks/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/by vimal/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Never used/).length).toBeGreaterThan(0);
    expect(screen.getAllByText('Stale').length).toBeGreaterThan(0);
  });
});
