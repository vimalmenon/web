import '@testing-library/jest-dom/vitest';
import { useState } from 'react';
import { cleanup, fireEvent, render, renderHook, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { MemoryRouter } from 'react-router-dom';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import AgentTreeNode from './AgentTreeNode';
import * as activeProfile from '../lib/activeProfile';
import type { TreeNode } from '../lib/agents';
import { API_BASE } from '../lib/helios';
import { agentObjectives, agentSkillSummaries } from '../mocks/fixtures';
import { handlers } from '../mocks/handlers';

const server = setupServer(...handlers);
const summary = agentSkillSummaries.oracle;
const objectives = agentObjectives.oracle;
const summaryUrl = `${API_BASE}/api/v1/agent-skills/fixture-root/summary`;
const objectivesUrl = `${API_BASE}/api/v1/agent-objectives/fixture-root`;
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterAll(() => server.close());

let fixture: TreeNode;

beforeEach(() => {
  fixture = {
    agent: {
      id: 'fixture-root',
      name: 'Fixture Root',
      role: 'Root role',
      responsibilities: ['Root responsibility'],
      capabilities: ['Root capability'],
      services: [
        {
          name: 'atlas',
          greekName: 'Atlas',
          mythRole: 'Titan',
          function: 'Primary mapping service',
        },
        {
          name: 'hestia',
          function: 'Secondary service',
        },
      ],
      reportsTo: null,
      initials: 'FR',
    },
    children: [
      {
        agent: {
          id: 'fixture-leaf',
          name: 'Fixture Leaf',
          role: 'Leaf role',
          responsibilities: ['Leaf responsibility'],
          capabilities: ['Leaf capability'],
          services: [],
          reportsTo: 'fixture-root',
          initials: 'FL',
        },
        children: [],
      },
    ],
  };
});

afterEach(() => {
  cleanup();
  server.resetHandlers();
  vi.restoreAllMocks();
  localStorage.removeItem(activeProfile.ACTIVE_PROFILE_STORAGE_KEY);
});

function ControlledNode({ node }: { node: TreeNode }) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  return (
    <ul>
      <AgentTreeNode
        node={node}
        expandedId={expandedId}
        onToggle={(id) => setExpandedId((current) => (current === id ? null : id))}
      />
    </ul>
  );
}

function openRoot() {
  const toggle = screen.getByRole('button', { name: 'Show details for Fixture Root' });
  fireEvent.click(toggle);
  return within(screen.getByTestId('agent-skills-panel'));
}

function SwitchProfile() {
  const { setActiveProfile } = activeProfile.useActiveProfile();
  return <button onClick={() => setActiveProfile('vimalmenon')}>Switch profile</button>;
}

describe('AgentTreeNode', () => {
  it('renders the agent, role, services, and child while collapsed', () => {
    render(<ControlledNode node={fixture} />);

    expect(screen.getByText('Fixture Root')).toBeTruthy();
    expect(screen.getByText('Root role')).toBeTruthy();
    expect(screen.getByText('Atlas')).toBeTruthy();
    expect(screen.getByText('hestia')).toBeTruthy();
    expect(screen.getByText('Fixture Leaf')).toBeTruthy();
  });

  it('renders decorative initials when the agent has no portrait', () => {
    render(<ControlledNode node={fixture} />);

    const avatar = screen.getByText('FR');
    expect(avatar).toBeTruthy();
    expect(avatar.parentElement?.getAttribute('aria-hidden')).toBe('true');
  });

  it('renders the agent portrait instead of initials when provided', () => {
    fixture.agent.avatar = '/avatars/fixture-root.jpg';
    render(<ControlledNode node={fixture} />);

    const image = screen.getByRole('img', { name: 'Fixture Root avatar' });
    expect(image.getAttribute('src')).toBe(fixture.agent.avatar);
    expect(screen.queryByText('FR')).toBeNull();

    fireEvent.error(image);

    expect(screen.queryByRole('img', { name: 'Fixture Root avatar' })).toBeNull();
    expect(screen.getByText('FR').parentElement?.getAttribute('aria-hidden')).toBe('true');
  });

  it('opens by keyboard and renders accessible member details with all skill groups', async () => {
    const [profileSkill] = summary.inherited;
    server.use(
      http.get(summaryUrl, () =>
        HttpResponse.json({
          ...summary,
          inherited: [
            { ...summary.shared[0], id: 'inherited-shared', name: 'Inherited shared skill' },
            { id: 'role', name: 'Inherited role skill', scope: 'role' },
            profileSkill,
            { id: 'profile-role', name: 'Inherited profile role skill', scope: 'profile_role' },
          ],
        })
      )
    );
    localStorage.setItem(activeProfile.ACTIVE_PROFILE_STORAGE_KEY, 'completeautomate');
    render(
      <MemoryRouter initialEntries={['/']}>
        <activeProfile.ActiveProfileProvider>
          <ControlledNode node={fixture} />
        </activeProfile.ActiveProfileProvider>
      </MemoryRouter>
    );
    expect(screen.queryByTestId('agent-skills-panel')).toBeNull();
    expect(screen.queryByRole('heading', { name: 'Responsibilities' })).toBeNull();

    const toggle = screen.getByRole('button', { name: 'Show details for Fixture Root' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(toggle).toHaveClass('min-h-11', 'w-11', 'focus-visible:outline-primary');
    expect(toggle).not.toHaveClass('sm:min-h-0');
    const user = userEvent.setup();
    await user.tab();
    expect(toggle).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText('Role')).toBeTruthy();
    expect(screen.getByText('Responsibilities')).toBeTruthy();
    expect(screen.getByText('Capabilities')).toBeTruthy();
    expect(screen.getByText('Mapped services')).toBeTruthy();
    expect(screen.getByText(/Primary mapping service/)).toBeTruthy();
    const panel = within(screen.getByTestId('agent-skills-panel'));
    for (const name of [
      'Skills created',
      'Enhanced skills',
      'Shared skills',
      'Business objectives',
    ]) {
      expect(await panel.findByRole('heading', { name, level: 3 })).toBeVisible();
    }
    const created = within(panel.getByRole('list', { name: 'Skills created' }));
    const [skill] = summary.created;
    expect(created.getByText(skill.name)).toBeVisible();
    expect(created.getByText(skill.description!)).toBeVisible();
    expect(created.getByText('profile_role')).toBeVisible();
    expect(created.getByText(skill.created_at!)).toHaveAttribute('datetime', skill.created_at);

    const active = panel.getByRole('heading', {
      name: 'completeautomate Complete Automate Active profile',
      level: 4,
    });
    expect(active.parentElement).toHaveClass('border-primary/40');
    const enhanced = within(
      panel.getByRole('list', { name: 'Enhanced skills for completeautomate' })
    );
    expect(enhanced.getByText('v2')).toBeVisible();
    expect(enhanced.getByText('2026-12-22T05:00:00Z')).toHaveAttribute(
      'datetime',
      '2026-12-22T05:00:00Z'
    );
    expect(panel.getByRole('heading', { name: 'role/shared', level: 4 })).toBeVisible();
    expect(panel.getByText('Backlog triage')).toBeVisible();

    const shared = within(panel.getByRole('list', { name: 'Shared skills' }));
    expect(shared.getByText('Evidence check')).toBeVisible();
    expect(shared.getByText('shared')).toBeVisible();
    const inherited = within(panel.getByRole('list', { name: 'Inherited skills' })).getAllByRole(
      'listitem'
    );
    for (const [index, scope] of ['profile_role', 'profile', 'role', 'shared'].entries()) {
      expect(within(inherited[index]).getByText(scope)).toBeVisible();
    }
    expect(within(inherited[1]).getByText('Delivery guardrails')).toBeVisible();
    expect(within(inherited[1]).getByText('completeautomate')).toBeVisible();
    expect(within(inherited[1]).getByText('profile registry')).toBeVisible();
    expect(
      panel.getByText('Keep backlog decisions aligned with the active profile.')
    ).toBeVisible();
    expect(panel.getByText('Every triaged story has an explicit scope decision.')).toBeVisible();

    await user.keyboard('{Enter}');
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByTestId('agent-skills-panel')).toBeNull();
  });

  it('shows a loading skeleton before skills arrive', async () => {
    render(<ControlledNode node={fixture} />);
    const panel = openRoot();
    expect(panel.getByText('Loading agent skills')).toBeInTheDocument();
    expect(await panel.findByRole('heading', { name: 'Skills created' })).toBeVisible();
    expect(panel.queryByText('Loading agent skills')).not.toBeInTheDocument();
  });

  it('shows an error and retries the failed request into content', async () => {
    server.use(http.get(summaryUrl, () => new HttpResponse(null, { status: 503 }), { once: true }));
    render(<ControlledNode node={fixture} />);
    const panel = openRoot();
    expect(await panel.findByRole('alert')).toHaveTextContent(
      'Unable to load agent skill summary (503)'
    );
    await userEvent.click(panel.getByRole('button', { name: 'Retry' }));
    expect(await panel.findByRole('heading', { name: 'Skills created' })).toBeVisible();
    expect(panel.getByText('Evidence check')).toBeVisible();
    expect(panel.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('shows empty notes for every group without hiding profile context', async () => {
    server.use(
      http.get(summaryUrl, () =>
        HttpResponse.json({
          ...summary,
          created: [],
          enhanced: {},
          shared: [],
          inherited: [],
          counts: undefined,
        })
      ),
      http.get(objectivesUrl, () => HttpResponse.json({ ...objectives, objectives: [], items: [] }))
    );
    render(<ControlledNode node={fixture} />);
    const panel = openRoot();
    for (const text of [
      'No skills learned yet for Admin (admin).',
      'No enhanced skills yet.',
      'No shared skills yet.',
      'No inherited skills yet.',
      'No business objectives yet.',
    ]) {
      expect(await panel.findByText(text)).toBeVisible();
    }
    expect(panel.getByText('Profile: Admin (admin)')).toBeVisible();
  });

  it.each(['provider', 'mocked hook'])(
    'refetches skills and objectives when the profile changes via the %s',
    async (source) => {
      const received = { skills: [] as (string | null)[], objectives: [] as (string | null)[] };
      server.use(
        http.get(summaryUrl, ({ request }) => {
          const profile = new URL(request.url).searchParams.get('profile');
          received.skills.push(profile);
          return HttpResponse.json({
            ...summary,
            created: [{ ...summary.created[0], name: `${profile} skill` }],
          });
        }),
        http.get(objectivesUrl, ({ request }) => {
          const profile = new URL(request.url).searchParams.get('profile');
          received.objectives.push(profile);
          return HttpResponse.json({
            ...objectives,
            objectives: [],
            items: [{ text: `${profile} objective` }],
          });
        })
      );
      const node = <ControlledNode node={fixture} />;
      const context = renderHook(activeProfile.useActiveProfile).result.current;
      const mock = source === 'mocked hook' ? vi.spyOn(activeProfile, 'useActiveProfile') : null;
      mock?.mockReturnValue({ ...context, activeProfile: 'completeautomate' });
      localStorage.setItem(activeProfile.ACTIVE_PROFILE_STORAGE_KEY, 'completeautomate');
      const { rerender } = render(
        mock ? (
          node
        ) : (
          <MemoryRouter initialEntries={['/']}>
            <activeProfile.ActiveProfileProvider>
              <SwitchProfile />
              {node}
            </activeProfile.ActiveProfileProvider>
          </MemoryRouter>
        )
      );
      const panel = openRoot();
      expect(await panel.findByText('completeautomate skill')).toBeVisible();
      expect(panel.getByText('completeautomate objective')).toBeVisible();
      expect(panel.getByText('Profile: Complete Automate (completeautomate)')).toBeVisible();
      if (mock) {
        mock.mockReturnValue({ ...context, activeProfile: 'vimalmenon' });
        rerender(<ControlledNode node={fixture} />);
      } else {
        await userEvent.click(screen.getByRole('button', { name: 'Switch profile' }));
      }
      expect(await panel.findByText('vimalmenon skill')).toBeVisible();
      expect(panel.getByText('vimalmenon objective')).toBeVisible();
      expect(panel.getByText('Profile: Vimal Menon (vimalmenon)')).toBeVisible();
      expect(panel.queryByText('completeautomate skill')).not.toBeInTheDocument();
      expect(panel.queryByText('completeautomate objective')).not.toBeInTheDocument();
      expect(received).toEqual({
        skills: ['completeautomate', 'vimalmenon'],
        objectives: ['completeautomate', 'vimalmenon'],
      });
    }
  );

  it('toggles a leaf node without children', () => {
    render(<ControlledNode node={fixture.children[0]} />);

    const button = screen.getByRole('button', {
      name: 'Show details for Fixture Leaf',
    });

    expect(screen.getByText('Fixture Leaf')).toBeTruthy();

    fireEvent.click(button);
    expect(button.getAttribute('aria-expanded')).toBe('true');

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Hide details for Fixture Leaf',
      })
    );
    expect(button.getAttribute('aria-expanded')).toBe('false');
  });
});
