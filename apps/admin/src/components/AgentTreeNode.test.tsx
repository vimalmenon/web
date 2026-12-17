import { useState } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import AgentTreeNode from './AgentTreeNode';
import type { TreeNode } from '../lib/agents';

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

  it('renders a decorative avatar with initials', () => {
    render(<ControlledNode node={fixture} />);

    const avatar = screen.getByText('FR');
    expect(avatar).toBeTruthy();
    expect(avatar.parentElement?.getAttribute('aria-hidden')).toBe('true');
  });

  it('reveals details when toggled', () => {
    render(<ControlledNode node={fixture} />);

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
