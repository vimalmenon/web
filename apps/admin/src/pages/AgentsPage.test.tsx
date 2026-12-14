import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import AgentsPage from './AgentsPage';

describe('AgentsPage', () => {
  beforeEach(() => {
    render(<AgentsPage />);
  });

  afterEach(cleanup);

  it('renders the agent hierarchy', () => {
    expect(screen.getByRole('heading', { name: 'AI Team' })).toBeTruthy();
    expect(screen.getByText('10 agents')).toBeTruthy();
    expect(screen.getByText('5 services')).toBeTruthy();
    expect(screen.getByText('Ask Sophia')).toBeTruthy();
    expect(screen.getByText('Product Owner')).toBeTruthy();
    expect(screen.getByText('Code Analyst')).toBeTruthy();
  });

  it('toggles agent details', () => {
    const button = screen.getByRole('button', {
      name: 'Show details for Ask Sophia',
    });

    fireEvent.click(button);

    expect(button.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByRole('heading', { name: 'Role' })).toBeTruthy();
    expect(screen.getByText('Responsibilities')).toBeTruthy();
    expect(screen.getByText('Route requests to the right specialist')).toBeTruthy();
    expect(screen.getByText('Capabilities')).toBeTruthy();
    expect(screen.getByText('Mapped services')).toBeTruthy();

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Hide details for Ask Sophia',
      })
    );

    expect(button.getAttribute('aria-expanded')).toBe('false');
  });

  it('allows only one agent to be expanded at a time', () => {
    fireEvent.click(
      screen.getByRole('button', {
        name: 'Show details for Product Owner',
      })
    );

    const productOwnerButton = screen.getByRole('button', {
      name: 'Hide details for Product Owner',
    });

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Show details for Ask Sophia',
      })
    );

    expect(productOwnerButton.getAttribute('aria-expanded')).toBe('false');
  });
});
