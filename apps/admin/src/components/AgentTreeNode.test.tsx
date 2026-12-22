import { useState } from 'react';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import AgentTreeNode from './AgentTreeNode';
import type { TreeNode } from '../lib/agents';
import { handlers } from '../mocks/handlers';

const server = setupServer(...handlers);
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

afterEach(cleanup);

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

  it('reveals details and the shared skill groups when toggled', async () => {
    render(<ControlledNode node={fixture} />);
    expect(screen.queryByTestId('agent-skills-panel')).toBeNull();

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Show details for Fixture Root',
      })
    );

    expect(
      screen
        .getByRole('button', { name: 'Hide details for Fixture Root' })
        .getAttribute('aria-expanded')
    ).toBe('true');
    expect(screen.getByText('Role')).toBeTruthy();
    expect(screen.getByText('Responsibilities')).toBeTruthy();
    expect(screen.getByText('Capabilities')).toBeTruthy();
    expect(screen.getByText('Mapped services')).toBeTruthy();
    expect(screen.getByText(/Primary mapping service/)).toBeTruthy();
    const panel = within(screen.getByTestId('agent-skills-panel'));
    for (const name of [
      'Created',
      'Enhanced per profile',
      'Shared',
      'Inherited',
      'Role objectives',
    ]) {
      expect(await panel.findByRole('heading', { name })).toBeTruthy();
    }
  });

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
