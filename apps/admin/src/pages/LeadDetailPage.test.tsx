import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useHeliosData } from '../context/HeliosDataContext';
import type { Lead } from '../lib/types';
import { LeadDetailPage } from './LeadDetailPage';
import { BreadcrumbProvider } from '../context/BreadcrumbContext';
import { Breadcrumbs } from '../components/Breadcrumbs';

vi.mock('../context/HeliosDataContext', () => ({ useHeliosData: vi.fn() }));

const RICH_LEAD: Lead = {
  id: 'lead-1',
  source: 'web',
  url: 'https://acme.com',
  title: 'Acme',
  company: 'Acme',
  score: 7,
  pain_point: 'pain',
  fit_reason: 'fit',
  angle: 'Pitch automation',
  urgency: 'high',
  state: 'discovery',
  seen_at: '2026-12-15T10:00:00Z',
  website: 'https://acme.com',
  linkedin: 'https://linkedin.com/in/acme',
  contact_name: 'Jane',
  contact_email: 'jane@acme.com',
  recent_news: ['Acme raises Series A', 'Acme launches'],
  tech_stack: ['React', 'FastAPI'],
  funding: 'Series A',
  budget_min: 5000,
  budget_max: 10000,
  budget_confidence: 'high',
  enriched_at: '2026-12-15T09:00:00Z',
  history: [
    { state: 'discovery', at: '2026-12-14T10:00:00Z' },
    { state: 'contacted', at: '2026-12-15T10:00:00Z' },
  ],
};

const baseContext = {
  messages: [],
  msgLoading: false,
  msgError: null,
  unreadCount: 0,
  fetchMessages: vi.fn(),
  markRead: vi.fn(),
  deleteMessage: vi.fn(),
  leads: [] as Lead[],
  leadLoading: false,
  leadError: null,
  leadDetail: null as Lead | null,
  detailLoading: false,
  fetchLeads: vi.fn(),
  fetchLeadDetail: vi.fn(),
  updateState: vi.fn(),
  hotCount: 0,
  warmCount: 0,
};

function mockCtx(overrides: Partial<typeof baseContext> = {}) {
  return { ...baseContext, ...overrides };
}

function renderPage() {
  render(
    <MemoryRouter initialEntries={['/leads/lead-1']}>
      <BreadcrumbProvider>
        <Breadcrumbs />
        <Routes>
          <Route path="/leads/:leadId" element={<LeadDetailPage />} />
        </Routes>
      </BreadcrumbProvider>
    </MemoryRouter>
  );
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('LeadDetailPage', () => {
  it('renders the lead, related links, and enrichment', () => {
    vi.mocked(useHeliosData).mockReturnValue(
      mockCtx({ leadDetail: RICH_LEAD, detailLoading: false, leads: [] })
    );

    renderPage();

    expect(screen.getAllByText('Acme').length).toBeGreaterThan(0);
    expect(screen.getAllByRole('link', { name: 'Leads' }).length).toBeGreaterThan(0);
    expect(screen.getByRole('link', { name: 'Messages' }).getAttribute('href')).toBe(
      '/work/messages'
    );
    expect(screen.getByText(/jane@acme\.com/)).toBeTruthy();
    expect(screen.getByText('Series A')).toBeTruthy();
    expect(screen.getByText('React')).toBeTruthy();
    expect(screen.getByText('Acme raises Series A')).toBeTruthy();
  });

  it('renders the loading state', () => {
    vi.mocked(useHeliosData).mockReturnValue(
      mockCtx({ detailLoading: true, leadDetail: null, leads: [] })
    );

    renderPage();

    expect(screen.getByText('Loading lead…')).toBeTruthy();
  });

  it('renders the not-found state', () => {
    vi.mocked(useHeliosData).mockReturnValue(
      mockCtx({ detailLoading: false, leadDetail: null, leads: [] })
    );

    renderPage();

    expect(screen.getByText('Lead not found')).toBeTruthy();
  });

  it('updates the lead state', () => {
    const updateState = vi.fn();
    vi.mocked(useHeliosData).mockReturnValue(
      mockCtx({ leadDetail: RICH_LEAD, detailLoading: false, leads: [], updateState })
    );

    renderPage();
    fireEvent.click(screen.getByRole('button', { name: 'contacted' }));

    expect(updateState).toHaveBeenCalledWith('lead-1', 'contacted');
  });

  it('renders breadcrumb navigation', () => {
    vi.mocked(useHeliosData).mockReturnValue(
      mockCtx({ leadDetail: RICH_LEAD, detailLoading: false, leads: [] })
    );
    renderPage();

    const breadcrumb = screen.getByRole('navigation', { name: 'Breadcrumb' });
    expect(breadcrumb).toBeTruthy();
    expect(screen.getAllByRole('link', { name: 'Leads' }).length).toBeGreaterThan(0);
  });
});
