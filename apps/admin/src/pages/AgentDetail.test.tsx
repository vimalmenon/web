import { cleanup, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';
import AgentDetail from './AgentDetail';

afterEach(cleanup);

function renderAgentDetail(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/agents/:id" element={<AgentDetail />} />
      </Routes>
    </MemoryRouter>
  );
}

describe('AgentDetail', () => {
  it.each([
    ['/agents/sophia', 'Ask Sophia', 'Reports to: Oracle'],
    ['/agents/oracle', 'Oracle', 'Reports to no one'],
  ])('renders the agent and reporting line at %s', (path, name, reportingLine) => {
    renderAgentDetail(path);

    expect(screen.getByRole('heading', { name, level: 1 })).toBeTruthy();
    expect(screen.getByText(reportingLine)).toBeTruthy();
  });

  it('links back to the org chart with a mobile touch target and visible focus', () => {
    renderAgentDetail('/agents/sophia');

    const link = screen.getByRole('link', { name: 'Org chart' });
    expect(link.tagName).toBe('A');
    expect(link.getAttribute('href')).toBe('/agents?tab=org-chart');
    expect(link.className.split(/\s+/)).toEqual(
      expect.arrayContaining([
        'min-h-11',
        'w-full',
        'sm:w-auto',
        'focus-visible:outline-2',
        'focus-visible:outline-offset-2',
        'focus-visible:outline-primary',
      ])
    );
  });

  it('shows a not-found note and keeps the org chart link for an unknown agent', () => {
    renderAgentDetail('/agents/unknown');

    expect(within(screen.getByRole('status')).getByText('Agent not found.')).toBeTruthy();
    const link = screen.getByRole('link', { name: 'Org chart' });
    expect(link.getAttribute('href')).toBe('/agents?tab=org-chart');
  });
});
