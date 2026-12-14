import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Navigate, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';
import Agents from './Agents';
import { AGENT_TOOLS } from '../nav/hubs';

afterEach(cleanup);

describe('Agents', () => {
  it('renders the page heading and agent count', () => {
    render(
      <MemoryRouter>
        <Agents />
      </MemoryRouter>
    );

    expect(screen.getByRole('heading', { name: 'AI Team' })).toBeTruthy();
    expect(screen.getByText('10 agents')).toBeTruthy();
  });

  it('lists every agent by name', () => {
    render(
      <MemoryRouter>
        <Agents />
      </MemoryRouter>
    );

    for (const name of [
      'Ask Sophia',
      'Product Owner',
      'Code Analyst',
      'Oracle',
      'UX Designer',
      'Q&A',
      'Wiki',
      'Blog Writer',
      'YouTube Script',
      'Marketing',
    ]) {
      expect(screen.getAllByText(name).length).toBeGreaterThan(0);
    }
  });

  it('renders both view tabs', () => {
    render(
      <MemoryRouter>
        <Agents />
      </MemoryRouter>
    );

    expect(screen.getByRole('tab', { name: 'Directory' })).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'Org chart' })).toBeTruthy();
  });

  it('renders the directory and tool cards by default', () => {
    render(
      <MemoryRouter>
        <Agents />
      </MemoryRouter>
    );

    expect(screen.getAllByText('Open tool').length).toBeGreaterThan(0);
    expect(screen.getByText('Tools')).toBeTruthy();
    for (const tool of AGENT_TOOLS) {
      expect(screen.getAllByText(tool.text).length).toBeGreaterThan(0);
    }
  });

  it('switches to the org chart view', () => {
    render(
      <MemoryRouter>
        <Agents />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('tab', { name: 'Org chart' }));

    expect(screen.getByText('5 services')).toBeTruthy();
    expect(screen.getByText('Ask Sophia')).toBeTruthy();
    expect(screen.queryByText('Tools')).toBeNull();
  });

  it('redirects the old org chart route to the org chart tab', () => {
    render(
      <MemoryRouter initialEntries={['/agents/org-chart']}>
        <Routes>
          <Route
            path="/agents/org-chart"
            element={<Navigate to="/agents?tab=org-chart" replace />}
          />
          <Route path="/agents" element={<Agents />} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('5 services')).toBeTruthy();
  });
});
