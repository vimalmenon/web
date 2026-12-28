import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import TeamPage from './TeamPage';
import { ActiveProfileProvider } from '../lib/activeProfile';

vi.mock('../lib/helios', async (importOriginal) => ({
  ...(await importOriginal()),
  listItems: vi.fn().mockResolvedValue([]),
  getProfilesHealth: vi.fn().mockResolvedValue({
    profiles: [
      { name: 'admin', warnings: [] },
      { name: 'vimalmenon', warnings: [] },
      { name: 'completeautomate', warnings: [] },
    ],
    active_profile: 'admin',
    generated_at: '2026-12-25T00:00:00+00:00',
  }),
  getProfilesDrift: vi.fn().mockResolvedValue({
    profiles: [],
    generated_at: '2026-12-25T00:00:00+00:00',
  }),
}));

afterEach(cleanup);

function renderTeam() {
  return render(
    <MemoryRouter initialEntries={['/team']}>
      <ActiveProfileProvider>
        <Routes>
          <Route path="/team" element={<TeamPage />} />
        </Routes>
      </ActiveProfileProvider>
    </MemoryRouter>
  );
}

describe('TeamPage', () => {
  it('renders the page heading', () => {
    renderTeam();
    expect(screen.getByRole('heading', { name: 'Team', level: 1 })).toBeTruthy();
  });

  it('shows the profile dropdown', () => {
    renderTeam();
    expect(screen.getByLabelText('Active profile')).toBeTruthy();
  });

  it('renders the org chart with team members', () => {
    renderTeam();
    // Org chart renders nodes with team member names
    expect(screen.getByText(/Oracle/i)).toBeTruthy();
    expect(screen.getByText(/Product Owner/i)).toBeTruthy();
    expect(screen.getByText(/Code Analyst/i)).toBeTruthy();
  });

  it('includes all team members in the org chart', () => {
    renderTeam();
    expect(screen.getByText(/SEO Agent/i)).toBeTruthy();
    expect(screen.getByText(/Quality Analyst/i)).toBeTruthy();
    // Apollo appears in both "Code Analyst (Apollo)" and standalone "Apollo"
    const apolloElements = screen.getAllByText(/Apollo/i);
    expect(apolloElements.length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText(/Sophia/i)).toBeTruthy();
    expect(screen.getByText(/UX Designer/i)).toBeTruthy();
    expect(screen.getByText(/Content Strategist/i)).toBeTruthy();
  });

  it('shows expand and reset controls', () => {
    renderTeam();
    expect(screen.getByRole('button', { name: /Expand all nodes/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Reset view/i })).toBeTruthy();
  });
});
