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

  it('lists team members with links to their pages', () => {
    renderTeam();
    const oracleLink = screen.getByRole('link', { name: /Oracle/i });
    expect(oracleLink).toBeTruthy();
    expect(oracleLink.getAttribute('href')).toBe('/team/oracle');

    const poLink = screen.getByRole('link', { name: /Product Owner/i });
    expect(poLink).toBeTruthy();
    expect(poLink.getAttribute('href')).toBe('/team/product-owner/overview');

    const codeAnalystLink = screen.getByRole('link', { name: /Code Analyst/i });
    expect(codeAnalystLink).toBeTruthy();
    expect(codeAnalystLink.getAttribute('href')).toBe('/team/code-analyst');
  });

  it('includes SEO agent, Quality Analyst, and Apollo links', () => {
    renderTeam();
    expect(screen.getByRole('link', { name: /SEO Agent/i })).toBeTruthy();
    expect(screen.getByRole('link', { name: /Quality Analyst/i })).toBeTruthy();
    // Apollo appears both as "Code Analyst (Apollo)" and as a standalone "Apollo" card
    const apolloLinks = screen.getAllByRole('link', { name: /Apollo/i });
    expect(apolloLinks.length).toBeGreaterThanOrEqual(2);
  });

  it('groups members under the expected sections', () => {
    renderTeam();
    expect(
      screen.getByRole('heading', { name: /Reports to Product Owner/i, level: 3 })
    ).toBeTruthy();
    expect(screen.getByRole('heading', { name: /Engineering sub-team/i, level: 3 })).toBeTruthy();
  });
});
