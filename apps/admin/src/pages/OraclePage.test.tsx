import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import OraclePage from './OraclePage';
import FocusManagement from '../components/FocusManagement';
import { createStory } from '../lib/helios';
import {
  activateProfile,
  answerQuestion,
  approveProposal,
  askQuestion,
  cloneProfile,
  deleteGuideline,
  digestOracle,
  focusOracle,
  getGapReport,
  getScopeQuota,
  getKnowledge,
  getOracleFocus,
  getOracleParameters,
  getProfilesDrift,
  getProfilesHealth,
  getProfileTimeline,
  getScopeProfileState,
  listGuidelines,
  listProposals,
  listQuestions,
  previewProfileActivation,
  proposeImprovements,
  queryOracle,
  rejectProposal,
  upsertGuideline,
} from '../lib/oracle';
import type {
  Guideline,
  OracleDecision,
  OracleFocus,
  OracleQuestion,
  Proposal,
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
  getOracleParameters: vi.fn(),
  getProfilesDrift: vi.fn(),
  getProfilesHealth: vi.fn(),
  getProfileTimeline: vi.fn(),
  getScopeProfileState: vi.fn(),
  getScopeQuota: vi.fn(),
  listGuidelines: vi.fn(),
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
vi.mock('../components/FocusManagement', () => ({ default: vi.fn(() => null) }));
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

const scopeProfileStateDefault = {
  profiles: PROFILES,
  activeProfile: 'admin',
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

const focusDefault: OracleFocus = {
  focus: 'Test focus',
  top_guidelines: [],
  recent_decisions: [],
  focused: [],
  defocused: [],
};

const guideline: Guideline = {
  id: 'pilot-guideline',
  title: 'Start with a pilot',
  content: 'Limit initial rollout to one team.',
  category: 'Launch',
  priority: 2,
  tags: [],
  created_at: '',
  updated_at: '',
};

const decision: OracleDecision = {
  id: 'pilot-decision',
  question: 'Should we launch?',
  decision: 'Run a pilot first',
  rationale: 'A pilot limits rollout risk.',
  clarifying_question: '',
  guidelines_used: [guideline.id],
  correct: null,
  created_at: '',
};

function renderOracle(tab?: 'Ask' | 'Knowledge' | 'Decisions' | 'Scope') {
  render(
    <MemoryRouter>
      <OraclePage />
    </MemoryRouter>
  );
  if (tab) fireEvent.click(screen.getByRole('tab', { name: tab }));
}

function fillField(name: string, value: string, role = 'textbox') {
  fireEvent.change(screen.getByRole(role, { name }), { target: { value } });
}

function clickButton(name: string) {
  fireEvent.click(screen.getByRole('button', { name }));
}

afterEach(cleanup);

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(listGuidelines).mockResolvedValue([]);
  vi.mocked(getOracleFocus).mockResolvedValue(focusDefault);
  vi.mocked(getOracleParameters).mockResolvedValue([]);
  vi.mocked(listProposals).mockResolvedValue([]);
  vi.mocked(listQuestions).mockResolvedValue([]);
  vi.mocked(getKnowledge).mockResolvedValue({ content: '', updated_at: null });
  vi.mocked(getScopeProfileState).mockResolvedValue(scopeProfileStateDefault);
  vi.mocked(activateProfile).mockResolvedValue({
    active_profile: 'admin',
    scope_version: 2,
    profile: PROFILES[0],
  });
  vi.mocked(getProfilesDrift).mockResolvedValue({
    profiles: [],
    total_classified_stories: 0,
    error: null,
  });
  vi.mocked(getProfilesHealth).mockResolvedValue({
    checked_at: null,
    error: null,
    profiles: [],
    total_warnings: 0,
  });
  vi.mocked(getScopeQuota).mockResolvedValue(quotaDefault);
  vi.mocked(getProfileTimeline).mockResolvedValue([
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
  ]);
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
  it('passes the loaded profiles and active profile to focus management', async () => {
    vi.mocked(getScopeProfileState).mockResolvedValue({
      ...scopeProfileStateDefault,
      activeProfile: 'completeautomate',
    });
    renderOracle();

    await waitFor(() =>
      expect(vi.mocked(FocusManagement).mock.lastCall?.[0]).toEqual({
        profiles: PROFILES,
        activeProfile: 'completeautomate',
      })
    );
  });

  it('keeps every Scope profiles button at the minimum touch target height', async () => {
    renderOracle('Scope');

    const profiles = within(await screen.findByRole('group', { name: 'Scope profiles' }));
    for (const button of profiles.getAllByRole('button')) {
      expect(button.classList.contains('min-h-11')).toBe(true);
    }
    expect(screen.getByRole('button', { name: 'New profile' }).classList.contains('min-h-11')).toBe(
      true
    );
  });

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

  it('renders scope profile health warnings on the Scope tab', async () => {
    vi.mocked(getProfilesHealth).mockResolvedValue({
      checked_at: '2026-12-22T00:00:00Z',
      error: null,
      profiles: [
        {
          healthy: false,
          label: 'Complete Automate',
          name: 'completeautomate',
          warnings: [
            {
              field: 'in_scope',
              kind: 'orphaned_focus_area',
              message: "Profile 'completeautomate': focus area 'Old Focus' no longer exists.",
              reference: 'focus:Old Focus',
            },
            {
              field: 'out_of_scope',
              kind: 'retired_route',
              message: "Profile 'completeautomate': route '/old' is retired or unreachable.",
              reference: 'route:/old',
            },
          ],
        },
      ],
      total_warnings: 2,
    });

    render(
      <MemoryRouter>
        <OraclePage />
      </MemoryRouter>
    );
    fireEvent.click(screen.getByRole('tab', { name: 'Scope' }));

    const list = await screen.findByRole('list', {
      name: 'Health warnings for Complete Automate',
    });
    expect(screen.getByText('2 health warnings')).toBeTruthy();
    expect(
      within(list)
        .getAllByRole('listitem')
        .map((item) => item.textContent)
    ).toEqual([
      "Profile 'completeautomate': focus area 'Old Focus' no longer exists.",
      "Profile 'completeautomate': route '/old' is retired or unreachable.",
    ]);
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

  it('shows a semantic quota line in each profile row and flags only off-target profiles', async () => {
    renderOracle('Scope');

    const profiles = within(await screen.findByRole('group', { name: 'Scope profiles' }));
    for (const { name, target_pct, actual_pct } of quotaDefault.profiles) {
      const profile = PROFILES.find((item) => item.name === name);
      const row = profiles.getByRole('button', { name: profile?.label ?? name }).parentElement;
      if (!row) throw new Error(`Missing profile row for ${name}`);

      const detail = await within(row).findByText(`Target ${target_pct}% · Actual ${actual_pct}%`);
      const definition = detail.closest('dd');
      expect(definition?.closest('dl')?.querySelector('dt')?.textContent).toBe('Allocation quota');

      const flag = within(row).queryByText('Off target ±10pt');
      if (name === 'admin') {
        expect(flag?.closest('dd')).toBe(definition);
        expect(flag?.parentElement?.classList.contains('text-warning')).toBe(true);
        expect(flag?.parentElement?.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
      } else {
        expect(flag).toBeNull();
      }
    }
  });

  it('shows quota values without row flags when there are no stories', async () => {
    vi.mocked(getScopeQuota).mockResolvedValue({ ...quotaDefault, total_stories: 0 });
    renderOracle('Scope');

    const profiles = within(await screen.findByRole('group', { name: 'Scope profiles' }));
    expect(await profiles.findByText('Target 20% · Actual 31%')).toBeTruthy();
    expect(profiles.queryByText(/Off target/)).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('renders quota values and flags only under- and over-tolerance profile rows', async () => {
    vi.mocked(getScopeQuota).mockResolvedValue({
      ...quotaDefault,
      profiles: [
        {
          name: 'admin',
          target_pct: 20,
          actual_pct: 30,
          actual_count: 3,
          delta_pct: 10,
          on_target: true,
        },
        {
          name: 'vimalmenon',
          target_pct: 30,
          actual_pct: 15,
          actual_count: 2,
          delta_pct: -15,
          on_target: false,
        },
        {
          name: 'completeautomate',
          target_pct: 50,
          actual_pct: 65,
          actual_count: 5,
          delta_pct: 15,
          on_target: false,
        },
      ],
      untagged_count: 0,
      untagged_pct: 0,
    });
    renderOracle('Scope');

    const quota = within(
      await screen.findByRole('region', { name: 'Allocation quota (last 30 days)' })
    );
    const profiles = within(screen.getByRole('group', { name: 'Scope profiles' }));
    for (const [label, values, count, status] of [
      ['Admin', 'Target 20% · Actual 30%', 3, 'On target'],
      ['Vimal Menon', 'Target 30% · Actual 15%', 2, 'Off target'],
      ['Complete Automate', 'Target 50% · Actual 65%', 5, 'Off target'],
    ] as const) {
      const summaryRow = quota.getByText(`${values} · ${count} stories`).closest('li');
      if (!summaryRow) throw new Error(`Missing quota summary row for ${label}`);
      expect(within(summaryRow).getByText(label)).toBeTruthy();
      expect(within(summaryRow).getByText(status)).toBeTruthy();

      const profileRow = profiles.getByRole('button', { name: label }).parentElement;
      if (!profileRow) throw new Error(`Missing profile row for ${label}`);
      const row = within(profileRow);
      const detail = row.getByText(values);
      if (status === 'Off target') {
        const badge = row.getByText('Off target ±10pt').parentElement;
        expect(badge?.closest('dd')).toBe(detail.closest('dd'));
        expect(badge?.classList.contains('text-warning')).toBe(true);
        expect(badge?.querySelector('svg.lucide-flag')?.getAttribute('aria-hidden')).toBe('true');
      } else {
        expect(row.queryByText(/Off target/)).toBeNull();
        expect(profileRow.querySelector('svg.lucide-flag')).toBeNull();
      }
    }
    expect(screen.getAllByText('On target')).toHaveLength(1);
    expect(screen.getAllByText('Off target')).toHaveLength(2);

    const indicator = await quota.findByText('Flag tolerance: ±10pt');
    const icon = indicator.parentElement?.querySelector('svg');
    expect(icon).toBeTruthy();
    expect(icon?.getAttribute('aria-hidden')).toBe('true');
  });

  it('shows loading without quota flags while profiles are already visible', async () => {
    vi.mocked(getScopeQuota).mockImplementation(() => new Promise(() => {}));
    renderOracle('Scope');

    const profiles = within(await screen.findByRole('group', { name: 'Scope profiles' }));
    for (const { label } of PROFILES) {
      expect(profiles.getByRole('button', { name: label })).toBeTruthy();
    }
    const quota = within(screen.getByRole('region', { name: 'Allocation quota' }));
    expect(quota.getByRole('heading', { name: 'Allocation quota' })).toBeTruthy();
    expect(quota.getByText('Loading')).toBeTruthy();
    expect(screen.queryByText(/^(On|Off) target/)).toBeNull();
    expect(screen.queryByText(/Flag tolerance/)).toBeNull();
    expect(profiles.queryByText('Allocation quota')).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('shows the unavailable quota state without hiding the profile switcher', async () => {
    vi.mocked(getScopeQuota).mockRejectedValue(new Error('quota unavailable'));

    render(
      <MemoryRouter>
        <OraclePage />
      </MemoryRouter>
    );
    fireEvent.click(screen.getByRole('tab', { name: 'Scope' }));

    expect(await screen.findByRole('button', { name: /Admin/ })).toBeTruthy();
    expect(
      await screen.findByText('Actual allocation share is unavailable right now.')
    ).toBeTruthy();
    const quota = within(screen.getByRole('region', { name: 'Allocation quota' }));
    expect(quota.queryByText(/Flag tolerance/)).toBeNull();
    const profiles = within(screen.getByRole('group', { name: 'Scope profiles' }));
    expect(profiles.queryByText('Allocation quota')).toBeNull();
  });

  it('requires confirmation before activating a different profile', async () => {
    vi.mocked(activateProfile).mockResolvedValue({
      active_profile: 'completeautomate',
      scope_version: 2,
      profile: PROFILES[1],
    });
    vi.mocked(getScopeProfileState).mockResolvedValue({
      ...scopeProfileStateDefault,
      activeProfile: 'completeautomate',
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
    vi.mocked(getScopeProfileState).mockResolvedValueOnce({
      ...scopeProfileStateDefault,
      activeProfile: 'completeautomate',
    });

    render(
      <MemoryRouter>
        <OraclePage />
      </MemoryRouter>
    );
    fireEvent.click(screen.getByRole('tab', { name: 'Scope' }));

    await screen.findByRole('button', { name: /Admin/ });
    fireEvent.click(screen.getByRole('button', { name: /Admin/ }));

    await waitFor(() =>
      expect(screen.getByRole('button', { name: /Admin/ }).getAttribute('aria-current')).toBe(
        'true'
      )
    );
    expect(activateProfile).toHaveBeenCalledWith('admin');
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

  it('shows the empty state without an error when there are no scope profiles', async () => {
    vi.mocked(getScopeProfileState).mockResolvedValue({
      ...scopeProfileStateDefault,
      profiles: [],
      activeProfile: '',
    });
    renderOracle('Scope');

    expect(await screen.findByText('No scope profiles yet.')).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('load error state', async () => {
    vi.mocked(getScopeProfileState).mockRejectedValue(
      new Error('Failed to load scope profiles: 502')
    );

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
    vi.mocked(getScopeProfileState).mockResolvedValue({
      ...scopeProfileStateDefault,
      profiles: [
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

describe('OraclePage overview', () => {
  it('shows top guidelines, recent decisions, and an empty focus target list', async () => {
    vi.mocked(getOracleFocus).mockResolvedValue({
      ...focusDefault,
      top_guidelines: [guideline],
      recent_decisions: [decision],
    });
    renderOracle();

    expect(await screen.findByText('Test focus')).toBeTruthy();
    expect(screen.getByText('[Launch] Start with a pilot')).toBeTruthy();
    expect(screen.getByText('Q: Should we launch? — Decision: Run a pilot first')).toBeTruthy();
    expect(screen.getByText('No focus targets yet.')).toBeTruthy();
  });

  it('focuses a target and defocuses it after clarification', async () => {
    vi.mocked(focusOracle)
      .mockResolvedValueOnce({
        action: 'focus',
        target: 'Pilot',
        clarifying_question: '',
        focused: ['Pilot'],
        defocused: ['Full rollout'],
      })
      .mockResolvedValueOnce({
        action: 'clarify',
        target: '',
        clarifying_question: 'Which launch?',
        focused: ['Pilot'],
        defocused: ['Full rollout'],
      })
      .mockResolvedValueOnce({
        action: 'defocus',
        target: 'Pilot',
        clarifying_question: '',
        focused: [],
        defocused: ['Pilot', 'Full rollout'],
      });
    renderOracle();

    fillField('Focus instruction', 'focus on the pilot');
    clickButton('Set focus');
    expect(await screen.findByText('Focused on Pilot')).toBeTruthy();
    expect(focusOracle).toHaveBeenNthCalledWith(1, 'focus on the pilot');
    expect(screen.getByText('Pilot')).toBeTruthy();
    expect(screen.getByText('Full rollout')).toBeTruthy();

    fillField('Focus instruction', 'defocus the launch');
    clickButton('Set focus');
    expect(await screen.findByText(/Which launch\?/)).toBeTruthy();
    fillField('Focus clarification', 'The pilot');
    clickButton('Answer');

    expect(await screen.findByText('Defocused Pilot')).toBeTruthy();
    expect(screen.queryByRole('textbox', { name: 'Focus clarification' })).toBeNull();
    expect(focusOracle).toHaveBeenNthCalledWith(
      3,
      'defocus the launch\n\nClarification: The pilot'
    );
    expect(getOracleFocus).toHaveBeenCalledTimes(3);
  });

  it('shows an error when updating focus fails', async () => {
    vi.mocked(focusOracle).mockRejectedValueOnce(new Error('focus unavailable'));
    renderOracle();

    expect(await screen.findByText('No focus details yet.')).toBeTruthy();
    fillField('Focus instruction', 'focus on the pilot');
    clickButton('Set focus');

    expect(await screen.findByText('Could not update the Oracle focus.')).toBeTruthy();
    expect(screen.queryByText('Focused on Pilot')).toBeNull();
  });
});

describe('OraclePage ask', () => {
  it('disables empty questions and renders the decision, rationale, and guidelines used', async () => {
    vi.mocked(queryOracle).mockResolvedValueOnce(decision);
    renderOracle('Ask');

    fillField('Oracle question', '   ');
    expect(screen.getByRole('button', { name: 'Ask Oracle' }).hasAttribute('disabled')).toBe(true);
    expect(queryOracle).not.toHaveBeenCalled();

    fillField('Oracle question', ' Should we launch? ');
    clickButton('Ask Oracle');
    expect(await screen.findByText(decision.decision)).toBeTruthy();
    expect(screen.getByText(decision.rationale)).toBeTruthy();
    expect(screen.getByText(guideline.id)).toBeTruthy();
    expect(queryOracle).toHaveBeenCalledWith(decision.question);
  });

  it('submits a clarification with the original question', async () => {
    vi.mocked(queryOracle)
      .mockResolvedValueOnce({
        ...decision,
        clarifying_question: 'Who is the audience?',
        guidelines_used: [],
      })
      .mockResolvedValueOnce(decision);
    renderOracle('Ask');

    fillField('Oracle question', decision.question);
    clickButton('Ask Oracle');
    expect(await screen.findByText(/Who is the audience\?/)).toBeTruthy();
    fillField('Clarification', 'One internal team');
    clickButton('Answer');

    expect(await screen.findByText(decision.decision)).toBeTruthy();
    expect(screen.queryByRole('textbox', { name: 'Clarification' })).toBeNull();
    expect(queryOracle).toHaveBeenNthCalledWith(
      2,
      'Should we launch?\n\nClarification: One internal team'
    );
  });

  it('shows an error when the Oracle query fails', async () => {
    vi.mocked(queryOracle).mockRejectedValueOnce(new Error('query unavailable'));
    renderOracle('Ask');

    fillField('Oracle question', decision.question);
    clickButton('Ask Oracle');

    expect(await screen.findByText('Could not query the Oracle.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Ask Oracle' }).hasAttribute('disabled')).toBe(false);
  });
});

describe('OraclePage knowledge', () => {
  it('asks the product owner a question and moves it from pending to answered', async () => {
    const question: OracleQuestion = {
      id: 'pilot-question',
      question: 'Who owns the pilot?',
      answer: '',
      status: 'pending',
      created_at: '',
      answered_at: null,
    };
    const answered = { ...question, answer: 'The launch team', status: 'answered' };
    vi.mocked(listQuestions)
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([question])
      .mockResolvedValueOnce([answered]);
    vi.mocked(askQuestion).mockResolvedValueOnce(question);
    vi.mocked(answerQuestion).mockResolvedValueOnce(answered);
    vi.mocked(getKnowledge).mockResolvedValue({
      content: 'Pilot planning notes',
      updated_at: null,
    });
    renderOracle('Knowledge');

    await screen.findByText('Pilot planning notes');
    fillField('Ask the product owner', question.question);
    clickButton('Ask');
    expect(await screen.findByText(question.question)).toBeTruthy();
    expect(screen.getByText('Pending questions')).toBeTruthy();
    expect(askQuestion).toHaveBeenCalledWith(question.question);

    fillField(`Answer: ${question.question}`, answered.answer);
    clickButton('Answer');
    expect(await screen.findByText('Q: Who owns the pilot? — A: The launch team')).toBeTruthy();
    expect(screen.getByText('Answered')).toBeTruthy();
    expect(screen.queryByText('Pending questions')).toBeNull();
    expect(answerQuestion).toHaveBeenCalledWith(question.id, answered.answer);
  });

  it('refreshes knowledge after a digest and shows an empty note when nothing changed', async () => {
    vi.mocked(getKnowledge).mockResolvedValueOnce({
      content: 'Initial knowledge',
      updated_at: null,
    });
    vi.mocked(getKnowledge).mockResolvedValue({
      content: 'The launch team owns the pilot.',
      updated_at: '2026-12-18',
    });
    vi.mocked(digestOracle)
      .mockResolvedValueOnce({
        updated: true,
        summary: 'Updated pilot ownership',
        last_digest_at: null,
      })
      .mockResolvedValueOnce({ updated: false, summary: 'No new knowledge', last_digest_at: null });
    renderOracle('Knowledge');

    expect(await screen.findByText('Initial knowledge')).toBeTruthy();
    clickButton('Digest knowledge');
    expect(await screen.findByText('Updated pilot ownership')).toBeTruthy();
    expect(await screen.findByText('The launch team owns the pilot.')).toBeTruthy();

    clickButton('Digest knowledge');
    expect(await screen.findByText('No new knowledge')).toBeTruthy();
    expect(screen.queryByText('Updated pilot ownership')).toBeNull();
  });

  it('adds and deletes guidelines, preserving the form or list when the request fails', async () => {
    vi.mocked(upsertGuideline)
      .mockRejectedValueOnce(new Error('save failed'))
      .mockResolvedValueOnce(guideline);
    vi.mocked(deleteGuideline)
      .mockRejectedValueOnce(new Error('delete failed'))
      .mockResolvedValueOnce(undefined);
    vi.mocked(listGuidelines)
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([guideline])
      .mockResolvedValueOnce([]);
    renderOracle('Knowledge');

    fillField('Guideline title', guideline.title);
    fillField('Guideline content', guideline.content);
    fillField('Guideline category', guideline.category);
    fillField('Guideline priority', '2', 'spinbutton');
    clickButton('Add guideline');
    expect(await screen.findByText('Could not save the guideline.')).toBeTruthy();
    expect(screen.getByText('No guidelines yet.')).toBeTruthy();

    clickButton('Add guideline');
    expect(await screen.findByText(guideline.title)).toBeTruthy();
    expect(screen.getByText('Launch · Priority 2')).toBeTruthy();
    expect(upsertGuideline).toHaveBeenLastCalledWith({
      title: guideline.title,
      content: guideline.content,
      category: guideline.category,
      priority: 2,
    });

    clickButton(`Delete ${guideline.title}`);
    expect(await screen.findByText('Could not delete the guideline.')).toBeTruthy();
    expect(screen.getByText(guideline.title)).toBeTruthy();
    clickButton(`Delete ${guideline.title}`);
    expect(await screen.findByText('No guidelines yet.')).toBeTruthy();
    expect(screen.queryByText(guideline.title)).toBeNull();
    expect(deleteGuideline).toHaveBeenLastCalledWith(guideline.id);
  });
});

describe('OraclePage decisions', () => {
  const proposal: Proposal = {
    id: 'pilot-proposal',
    type: 'guideline',
    title: 'Add a pilot checklist',
    content: 'Record ownership and rollback steps.',
    category: 'Launch',
    priority: 2,
    status: 'pending',
    created_at: '',
  };

  it('suggests improvements and moves approved and rejected proposals into the processed list', async () => {
    const other = { ...proposal, id: 'rollout-proposal', title: 'Skip pilot review' };
    const approved = { ...proposal, status: 'approved' };
    const rejected = { ...other, status: 'rejected' };
    vi.mocked(proposeImprovements)
      .mockRejectedValueOnce(new Error('proposals unavailable'))
      .mockResolvedValueOnce([proposal, other]);
    vi.mocked(listProposals)
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([proposal, other])
      .mockResolvedValueOnce([approved, other])
      .mockResolvedValueOnce([approved, rejected]);
    vi.mocked(approveProposal).mockResolvedValueOnce(approved);
    vi.mocked(rejectProposal).mockResolvedValueOnce(rejected);
    renderOracle('Decisions');

    clickButton('Propose improvements');
    expect(await screen.findByText('Could not propose improvements.')).toBeTruthy();
    expect(screen.getByText('No proposals yet.')).toBeTruthy();
    clickButton('Propose improvements');
    expect(await screen.findByText('2 proposals suggested')).toBeTruthy();

    const firstProposal = screen.getByText(proposal.title).parentElement;
    if (!firstProposal) throw new Error('Missing pending proposal');
    fireEvent.click(within(firstProposal).getByRole('button', { name: 'Approve' }));
    expect(await screen.findByText('Add a pilot checklist · approved')).toBeTruthy();
    expect(approveProposal).toHaveBeenCalledWith(proposal.id);

    clickButton('Reject');
    expect(await screen.findByText('Skip pilot review · rejected')).toBeTruthy();
    expect(rejectProposal).toHaveBeenCalledWith(other.id);
    expect(screen.queryByRole('button', { name: 'Approve' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Reject' })).toBeNull();
  });

  it('generates gap reports, shows severity, and reports share success and failure', async () => {
    const gaps = [
      {
        title: 'No rollback plan',
        description: 'Define the rollback steps.',
        severity: 'High',
        priority: 5,
      },
      {
        title: 'No launch owner',
        description: 'Assign a launch owner.',
        severity: 'Medium',
        priority: 2,
      },
      { title: 'No FAQ', description: 'Document common questions.', severity: 'Low', priority: 1 },
    ];
    vi.mocked(getGapReport)
      .mockRejectedValueOnce(new Error('report unavailable'))
      .mockResolvedValueOnce({ gaps, baseline: [] })
      .mockResolvedValueOnce({ gaps: [], baseline: [] });
    vi.mocked(createStory)
      .mockResolvedValueOnce({ identifier: 'COM-1', url: null })
      .mockRejectedValueOnce(new Error('share unavailable'));
    renderOracle('Decisions');

    clickButton('Generate report');
    expect(await screen.findByText('Could not generate the gap report.')).toBeTruthy();
    clickButton('Generate report');
    expect(await screen.findByText(gaps[0].title)).toBeTruthy();
    expect(screen.getByText('High').classList.contains('text-danger')).toBe(true);
    expect(screen.getByText('Medium').classList.contains('text-warning')).toBe(true);
    expect(screen.getByText('Low').classList.contains('text-muted')).toBe(true);

    const rollbackCard = screen.getByText(gaps[0].title).closest('div.rounded-lg');
    const launchCard = screen.getByText(gaps[1].title).closest('div.rounded-lg');
    if (!(rollbackCard instanceof HTMLElement) || !(launchCard instanceof HTMLElement)) {
      throw new Error('Missing gap cards');
    }
    fireEvent.click(within(rollbackCard).getByRole('button', { name: 'Share to PM' }));
    expect(await within(rollbackCard).findByRole('button', { name: 'Shared ✓' })).toBeTruthy();
    expect(createStory).toHaveBeenNthCalledWith(1, gaps[0].title, gaps[0].description, 4);

    fireEvent.click(within(launchCard).getByRole('button', { name: 'Share to PM' }));
    expect(await screen.findByText('Could not share the gap to PM.')).toBeTruthy();
    expect(within(launchCard).getByRole('button', { name: 'Share to PM' })).toBeTruthy();
    expect(createStory).toHaveBeenNthCalledWith(2, gaps[1].title, gaps[1].description, 2);

    clickButton('Generate report');
    expect(await screen.findByText('No gaps identified')).toBeTruthy();
    expect(screen.queryByText(gaps[0].title)).toBeNull();
  });
});
