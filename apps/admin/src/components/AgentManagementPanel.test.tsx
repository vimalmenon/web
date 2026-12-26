import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { chooseSelectOption } from '../test/select';
import AgentManagementPanel from './AgentManagementPanel';
import { AGENT_PROFILES, type AgentRegistryRecord } from '../lib/agentRegistry';

afterEach(() => {
  cleanup();
  document.body.style.pointerEvents = '';
});

function record(overrides: Partial<AgentRegistryRecord> = {}): AgentRegistryRecord {
  return {
    agent_id: 'oracle',
    name: 'Oracle',
    role: 'Decision maker',
    responsibilities: ['Apply guidelines'],
    parent_id: null,
    profile_enabled: [...AGENT_PROFILES],
    objectives: [{ text: 'Apply guidelines' }],
    lessons_enabled: true,
    ...overrides,
  };
}

const records: AgentRegistryRecord[] = [
  record(),
  record({
    agent_id: 'product-owner',
    name: 'Product Owner',
    role: 'Backlog ownership',
    responsibilities: ['Own the backlog'],
    parent_id: 'oracle',
    profile_enabled: ['admin', 'completeautomate'],
  }),
  record({
    agent_id: 'seo',
    name: 'SEO Agent',
    role: 'Search visibility',
    responsibilities: ['Audit pages'],
    parent_id: 'product-owner',
    profile_enabled: ['completeautomate', 'vimalmenon'],
    lessons_enabled: false,
  }),
];

describe('AgentManagementPanel', () => {
  it('shows a loading skeleton and then the visual hierarchy', async () => {
    const loadRecords = vi.fn().mockResolvedValue(records);
    render(<AgentManagementPanel loadRecords={loadRecords} />);

    expect(screen.getByRole('status', { name: 'Loading agent registry' })).toBeTruthy();
    expect(await screen.findByRole('heading', { name: 'Agent management' })).toBeTruthy();
    expect(screen.getByText('3 agents')).toBeTruthy();
    const hierarchy = screen.getByRole('region', { name: 'Agent hierarchy' });
    expect(within(hierarchy).getByText('Oracle')).toBeTruthy();
    expect(within(hierarchy).getByText('Product Owner')).toBeTruthy();
    expect(within(hierarchy).getByText('SEO Agent')).toBeTruthy();
    expect(within(hierarchy).getAllByText('Lessons on').length).toBeGreaterThan(0);
    expect(within(hierarchy).getByRole('button', { name: 'Edit Oracle' })).toBeTruthy();
    expect(within(hierarchy).getByRole('button', { name: 'Delete SEO Agent' })).toBeTruthy();
  });

  it('shows a retryable error state when loading fails', async () => {
    const loadRecords = vi
      .fn()
      .mockRejectedValueOnce(new Error('registry offline'))
      .mockResolvedValueOnce(records);
    const user = userEvent.setup();
    render(<AgentManagementPanel loadRecords={loadRecords} />);

    expect((await screen.findByRole('alert')).textContent).toContain('registry offline');
    await user.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByRole('heading', { name: 'Agent management' })).toBeTruthy();
  });

  it('shows an empty state that opens the create dialog', async () => {
    const user = userEvent.setup();
    render(<AgentManagementPanel loadRecords={vi.fn().mockResolvedValue([])} />);

    expect(await screen.findByText(/No agents registered yet/)).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Add agent' }));
    expect(screen.getByRole('dialog', { name: 'Create agent' })).toBeTruthy();
  });

  it('creates an agent with responsibilities, parent and profile enablement', async () => {
    const user = userEvent.setup();
    const saveRecord = vi
      .fn()
      .mockImplementation((payload: AgentRegistryRecord) => Promise.resolve(payload));
    render(
      <AgentManagementPanel
        loadRecords={vi.fn().mockResolvedValue(records)}
        saveRecord={saveRecord}
      />
    );
    await screen.findByRole('heading', { name: 'Agent management' });

    await user.click(screen.getByRole('button', { name: 'Add agent' }));
    const dialog = screen.getByRole('dialog', { name: 'Create agent' });
    await user.type(within(dialog).getByLabelText('Agent ID'), 'release-manager');
    await user.type(within(dialog).getByLabelText('Name'), 'Release Manager');
    await user.type(within(dialog).getByLabelText('Role'), 'Owns releases');
    await user.type(
      within(dialog).getByLabelText(/Responsibilities/),
      'Approve releases\nCoordinate rollouts'
    );
    await chooseSelectOption(
      within(dialog).getByRole('combobox', { name: 'Reports to' }),
      'Oracle (oracle)'
    );
    await user.click(within(dialog).getByRole('checkbox', { name: 'Vimal Menon' }));
    await user.click(within(dialog).getByRole('button', { name: 'Create agent' }));

    await waitFor(() => expect(saveRecord).toHaveBeenCalledTimes(1));
    expect(saveRecord).toHaveBeenCalledWith({
      agent_id: 'release-manager',
      name: 'Release Manager',
      role: 'Owns releases',
      responsibilities: ['Approve releases', 'Coordinate rollouts'],
      parent_id: 'oracle',
      profile_enabled: ['admin', 'completeautomate'],
      objectives: [],
      lessons_enabled: true,
    });
    expect(await screen.findByText('Created Release Manager.')).toBeTruthy();
    expect(screen.getByText('Release Manager')).toBeTruthy();
    expect(screen.getByText('4 agents')).toBeTruthy();
  });

  it('validates required fields, duplicate ids and cycles before saving', async () => {
    const user = userEvent.setup();
    const saveRecord = vi.fn();
    render(
      <AgentManagementPanel
        loadRecords={vi.fn().mockResolvedValue(records)}
        saveRecord={saveRecord}
      />
    );
    await screen.findByRole('heading', { name: 'Agent management' });

    await user.click(screen.getByRole('button', { name: 'Add agent' }));
    let dialog = screen.getByRole('dialog', { name: 'Create agent' });
    await user.click(within(dialog).getByRole('button', { name: 'Create agent' }));
    expect(within(dialog).getByRole('alert').textContent).toContain('Agent ID is required.');
    expect(within(dialog).getByRole('alert').textContent).toContain('Name is required.');

    await user.type(within(dialog).getByLabelText('Agent ID'), 'oracle');
    await user.type(within(dialog).getByLabelText('Name'), 'Duplicate');
    await user.type(within(dialog).getByLabelText('Role'), 'Role');
    await user.click(within(dialog).getByRole('button', { name: 'Create agent' }));
    expect(within(dialog).getByRole('alert').textContent).toContain(
      'Agent ID "oracle" already exists.'
    );
    expect(saveRecord).not.toHaveBeenCalled();
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));

    await user.click(screen.getByRole('button', { name: 'Edit Product Owner' }));
    dialog = screen.getByRole('dialog', { name: 'Edit agent' });
    const parent = within(dialog).getByRole('combobox', { name: 'Reports to' });
    await user.click(parent);
    expect(screen.queryByRole('option', { name: /Product Owner/ })).toBeNull();
    expect(screen.queryByRole('option', { name: /SEO Agent/ })).toBeNull();
    await user.keyboard('{Escape}');
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));
  });

  it('edits an agent and keeps existing objectives and lessons settings', async () => {
    const user = userEvent.setup();
    const saveRecord = vi
      .fn()
      .mockImplementation((payload: AgentRegistryRecord) => Promise.resolve(payload));
    render(
      <AgentManagementPanel
        loadRecords={vi.fn().mockResolvedValue(records)}
        saveRecord={saveRecord}
      />
    );
    await screen.findByRole('heading', { name: 'Agent management' });

    await user.click(screen.getByRole('button', { name: 'Edit Oracle' }));
    const dialog = screen.getByRole('dialog', { name: 'Edit agent' });
    expect(within(dialog).getByLabelText('Agent ID')).toHaveProperty('disabled', true);
    await user.clear(within(dialog).getByLabelText('Name'));
    await user.type(within(dialog).getByLabelText('Name'), 'Oracle Prime');
    await user.click(within(dialog).getByRole('button', { name: 'Save changes' }));

    await waitFor(() => expect(saveRecord).toHaveBeenCalledTimes(1));
    expect(saveRecord.mock.calls[0][0]).toMatchObject({
      agent_id: 'oracle',
      name: 'Oracle Prime',
      parent_id: null,
      objectives: [{ text: 'Apply guidelines' }],
      lessons_enabled: true,
    });
    expect(await screen.findByText('Updated Oracle Prime.')).toBeTruthy();
    expect(screen.getByText('Oracle Prime')).toBeTruthy();
  });

  it('shows save errors inside the dialog and requires a profile', async () => {
    const user = userEvent.setup();
    const saveRecord = vi.fn().mockRejectedValue(new Error('unknown parent ghost'));
    render(
      <AgentManagementPanel
        loadRecords={vi.fn().mockResolvedValue(records)}
        saveRecord={saveRecord}
      />
    );
    await screen.findByRole('heading', { name: 'Agent management' });

    await user.click(screen.getByRole('button', { name: 'Edit SEO Agent' }));
    const dialog = screen.getByRole('dialog', { name: 'Edit agent' });
    await user.click(within(dialog).getByRole('checkbox', { name: 'Complete Automate' }));
    await user.click(within(dialog).getByRole('checkbox', { name: 'Vimal Menon' }));
    await user.click(within(dialog).getByRole('button', { name: 'Save changes' }));
    expect(within(dialog).getByRole('alert').textContent).toContain('Select at least one profile.');
    expect(saveRecord).not.toHaveBeenCalled();

    await user.click(within(dialog).getByRole('checkbox', { name: 'Admin' }));
    await user.click(within(dialog).getByRole('button', { name: 'Save changes' }));
    expect((await within(dialog).findByRole('alert')).textContent).toContain(
      'unknown parent ghost'
    );
  });

  it('deletes an agent after confirmation and reparents its children', async () => {
    const user = userEvent.setup();
    const deleteRecord = vi.fn().mockResolvedValue(undefined);
    render(
      <AgentManagementPanel
        loadRecords={vi.fn().mockResolvedValue(records)}
        deleteRecord={deleteRecord}
      />
    );
    await screen.findByRole('heading', { name: 'Agent management' });

    await user.click(screen.getByRole('button', { name: 'Delete Product Owner' }));
    const dialog = screen.getByRole('dialog', { name: 'Delete agent' });
    expect(within(dialog).getByText(/Product Owner/)).toBeTruthy();
    await user.click(within(dialog).getByRole('button', { name: 'Delete agent' }));

    await waitFor(() => expect(deleteRecord).toHaveBeenCalledWith('product-owner'));
    expect(await screen.findByText('Deleted Product Owner.')).toBeTruthy();
    expect(screen.queryByText('Product Owner')).toBeNull();
    expect(screen.getByText('2 agents')).toBeTruthy();
    expect(screen.getByText('SEO Agent')).toBeTruthy();
  });

  it('shows delete failures and can cancel the confirmation', async () => {
    const user = userEvent.setup();
    const deleteRecord = vi.fn().mockRejectedValue(new Error('clio down'));
    render(
      <AgentManagementPanel
        loadRecords={vi.fn().mockResolvedValue(records)}
        deleteRecord={deleteRecord}
      />
    );
    await screen.findByRole('heading', { name: 'Agent management' });

    await user.click(screen.getByRole('button', { name: 'Delete SEO Agent' }));
    let dialog = screen.getByRole('dialog', { name: 'Delete agent' });
    await user.click(within(dialog).getByRole('button', { name: 'Delete agent' }));
    expect((await within(dialog).findByRole('alert')).textContent).toContain('clio down');
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('dialog', { name: 'Delete agent' })).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Delete SEO Agent' }));
    dialog = screen.getByRole('dialog', { name: 'Delete agent' });
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog', { name: 'Delete agent' })).toBeNull();
  });
});
