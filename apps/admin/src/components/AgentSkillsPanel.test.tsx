import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { agentObjectives, agentSkillSummaries } from '../mocks/fixtures';
import { useOptionalActiveProfile, type ActiveProfileContextValue } from '../lib/activeProfile';
import AgentSkillsPanel from './AgentSkillsPanel';

vi.mock('../lib/helios', async (importOriginal) => ({
  ...(await importOriginal()),
  apiHeaders: vi.fn().mockResolvedValue({}),
}));

vi.mock('../lib/activeProfile', async (importOriginal) => ({
  ...(await importOriginal()),
  useOptionalActiveProfile: vi.fn(),
}));

const summary = agentSkillSummaries.oracle;
const objectives = agentObjectives.oracle;
const respond = (url: string) =>
  Response.json(url.includes('/agent-skills/') ? summary : objectives);
const fetchMock = vi.fn<(url: string) => Promise<Response>>();
const useProfile = vi.mocked(useOptionalActiveProfile);

beforeEach(() => {
  useProfile.mockReturnValue(null);
  fetchMock.mockReset().mockImplementation(async (url) => respond(url));
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it('shows loading and then the skill groups, objective details, and digest state without a provider', async () => {
  render(<AgentSkillsPanel agentId="oracle" />);
  expect(screen.getByText('Loading agent skills')).toBeTruthy();
  const panel = within(screen.getByTestId('agent-skills-panel'));
  expect(panel.getByRole('heading', { name: 'Skills and objectives' })).toBeTruthy();
  for (const name of [
    'Created',
    'Enhanced per profile',
    'Shared / inherited',
    'Shared',
    'Inherited',
    'Role objectives',
  ]) {
    expect(await panel.findByRole('heading', { name })).toBeTruthy();
  }
  expect(
    within(panel.getByRole('list', { name: 'Created skills' })).getByText('Scope review')
  ).toBeTruthy();
  const enhanced = within(
    panel.getByRole('list', { name: 'Enhanced skills for completeautomate' })
  );
  expect(enhanced.getByText('v2')).toBeTruthy();
  expect(enhanced.getByText(`Digest run ${summary.last_digest_run_id}`)).toBeTruthy();
  expect(panel.getByRole('heading', { name: 'Role / shared' })).toBeTruthy();
  expect(panel.getByText('Evidence check')).toBeTruthy();
  expect(panel.getByText('Delivery guardrails')).toBeTruthy();
  expect(panel.getByText('product-owner')).toBeTruthy();
  expect(panel.getByText('Every triaged story has an explicit scope decision.')).toBeTruthy();
  expect(panel.getByText('Kill switch: enabled')).toBeTruthy();
  expect(panel.getByText(`Last digest run ${summary.last_digest_run_id}`)).toBeTruthy();
});

it('tracks the active profile unless an explicit profile is provided', async () => {
  const context: ActiveProfileContextValue = {
    profiles: [],
    activeProfile: 'completeautomate',
    serverActiveProfile: 'completeautomate',
    allocations: { admin: 20, vimalmenon: 30, completeautomate: 50 },
    loading: false,
    error: null,
    fallbackNotice: null,
    setActiveProfile: vi.fn(),
    reload: vi.fn(),
  };
  useProfile.mockReturnValue(context);
  const { rerender } = render(<AgentSkillsPanel agentId="oracle" />);
  await screen.findByRole('heading', { name: 'Created' });
  useProfile.mockReturnValue({ ...context, activeProfile: 'admin' });
  rerender(<AgentSkillsPanel agentId="oracle" />);
  await screen.findByRole('heading', { name: 'Created' });
  rerender(<AgentSkillsPanel agentId="oracle" profile="vimalmenon" />);
  await screen.findByRole('heading', { name: 'Created' });
  expect(fetchMock.mock.calls.map(([url]) => new URL(url).searchParams.get('profile'))).toEqual([
    'completeautomate',
    'completeautomate',
    'admin',
    'admin',
    'vimalmenon',
    'vimalmenon',
  ]);
});

it('shows an error and retries into the empty groups and disabled kill-switch state', async () => {
  fetchMock.mockResolvedValueOnce(new Response(null, { status: 503 }));
  render(<AgentSkillsPanel agentId="oracle" />);
  expect((await screen.findByRole('alert')).textContent).toContain(
    'Unable to load agent skill summary (503)'
  );
  fetchMock.mockImplementation(async (url) =>
    Response.json(
      url.includes('/agent-skills/')
        ? {
            ...summary,
            created: [],
            enhanced: {},
            shared: [],
            inherited: [],
            counts: { created: 0, enhanced: 0, shared: 0, inherited: 0 },
            kill_switch_state: { disabled: true, disabled_by: 'operator' },
          }
        : { ...objectives, objectives: null, items: [] }
    )
  );
  await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
  await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());
  for (const text of [
    'No created skills yet.',
    'No enhanced skills yet.',
    'No shared skills yet.',
    'No inherited skills yet.',
    'No role objectives yet.',
    'Kill switch: disabled (operator)',
  ]) {
    expect(await screen.findByText(text)).toBeTruthy();
  }
});
