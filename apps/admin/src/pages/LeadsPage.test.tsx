import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LeadsPage } from './LeadsPage';
import { useHeliosData } from '../context/HeliosDataContext';
import type { Lead, Message } from '../lib/types';
import { chooseSelectOption } from '../test/select';

vi.mock('../context/HeliosDataContext', () => ({
  useHeliosData: vi.fn(),
}));

const LEADS: Lead[] = [
  {
    id: 'lead-a',
    source: 'scout',
    url: 'https://alpha.example',
    title: 'Alpha opportunity',
    company: 'Alpha',
    score: 9,
    pain_point: 'Slow reporting',
    fit_reason: 'Strong fit',
    angle: 'Automation',
    urgency: 'high',
    state: 'won',
    seen_at: '2026-12-15T10:00:00Z',
    website: null,
    linkedin: null,
    contact_name: null,
    contact_email: null,
    recent_news: [],
    tech_stack: [],
    funding: null,
    budget_min: null,
    budget_max: null,
    budget_confidence: null,
    enriched_at: null,
    history: [],
  },
  {
    id: 'lead-b',
    source: 'scout',
    url: 'https://beta.example',
    title: 'Beta opportunity',
    company: 'Beta',
    score: 5,
    pain_point: 'Manual workflows',
    fit_reason: 'Good fit',
    angle: 'Efficiency',
    urgency: 'medium',
    state: 'contacted',
    seen_at: '2026-12-14T10:00:00Z',
    website: null,
    linkedin: null,
    contact_name: null,
    contact_email: null,
    recent_news: [],
    tech_stack: [],
    funding: null,
    budget_min: null,
    budget_max: null,
    budget_confidence: null,
    enriched_at: null,
    history: [],
  },
  {
    id: 'lead-c',
    source: 'scout',
    url: 'https://charlie.example',
    title: 'Charlie opportunity',
    company: 'Charlie',
    score: 2,
    pain_point: 'Unclear process',
    fit_reason: 'Limited fit',
    angle: 'Visibility',
    urgency: 'low',
    state: 'not_interested',
    seen_at: '2026-12-13T10:00:00Z',
    website: null,
    linkedin: null,
    contact_name: null,
    contact_email: null,
    recent_news: [],
    tech_stack: [],
    funding: null,
    budget_min: null,
    budget_max: null,
    budget_confidence: null,
    enriched_at: null,
    history: [],
  },
  {
    id: 'lead-hn',
    source: 'hackernews',
    url: 'https://news.ycombinator.com/item?id=1',
    title: 'HN opportunity',
    company: 'HNCorp',
    score: 7,
    pain_point: 'Show HN launch',
    fit_reason: 'Good fit',
    angle: 'Dev tools',
    urgency: 'medium',
    state: 'discovery',
    seen_at: '2026-12-12T10:00:00Z',
    website: null,
    linkedin: null,
    contact_name: null,
    contact_email: null,
    recent_news: [],
    tech_stack: [],
    funding: null,
    budget_min: null,
    budget_max: null,
    budget_confidence: null,
    enriched_at: null,
    history: [],
  },
];

const contextValue = (leads: Lead[], leadError: string | null) => ({
  messages: [] as Message[],
  msgLoading: false,
  msgError: null,
  unreadCount: 0,
  fetchMessages: vi.fn(),
  markRead: vi.fn(),
  deleteMessage: vi.fn(),
  leads,
  leadLoading: false,
  leadError,
  fetchLeads: vi.fn(),
  leadDetail: null,
  detailLoading: false,
  fetchLeadDetail: vi.fn(),
  updateState: vi.fn(),
  hotCount: 0,
  warmCount: 0,
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('LeadsPage', () => {
  it('uses fluid max-width classes for truncated lead cells', () => {
    vi.mocked(useHeliosData).mockReturnValue(contextValue(LEADS, null));
    render(
      <MemoryRouter>
        <LeadsPage />
      </MemoryRouter>
    );
    const company = screen.getByText('Alpha');
    const pain = screen.getByText('Slow reporting');
    for (const cell of [company, pain]) {
      expect(cell.className).toContain('max-w-full');
      expect(cell.className).not.toMatch(/max-w-\[\d+px\]/);
    }
  });

  it('renders leads and related links', () => {
    vi.mocked(useHeliosData).mockReturnValue(contextValue(LEADS, null));
    render(
      <MemoryRouter>
        <LeadsPage />
      </MemoryRouter>
    );
    expect(screen.getByText('Pipeline')).toBeTruthy();
    expect(screen.getByText('Related')).toBeTruthy();
    const link = screen.getByRole('link', { name: 'Messages' });
    expect(link.getAttribute('href')).toBe('/work/messages');
    expect(screen.getByText('Alpha')).toBeTruthy();
    expect(screen.getByText('Beta')).toBeTruthy();
    expect(screen.getByText('Charlie')).toBeTruthy();
    expect(screen.getByText('9/10')).toBeTruthy();
    expect(screen.getByText('5/10')).toBeTruthy();
    expect(screen.getByText('2/10')).toBeTruthy();
  });

  it('renders the empty state', () => {
    vi.mocked(useHeliosData).mockReturnValue(contextValue([], null));
    render(
      <MemoryRouter>
        <LeadsPage />
      </MemoryRouter>
    );
    expect(screen.getByText('Pipeline')).toBeTruthy();
    expect(screen.getByText('No leads in the pipeline yet.')).toBeTruthy();
  });

  it('renders the error state', () => {
    vi.mocked(useHeliosData).mockReturnValue(contextValue([], 'fail'));
    render(
      <MemoryRouter>
        <LeadsPage />
      </MemoryRouter>
    );
    expect(screen.getByText('fail')).toBeTruthy();
  });

  it('filters to only hackernews leads when the HN source is selected', async () => {
    vi.mocked(useHeliosData).mockReturnValue(contextValue(LEADS, null));
    render(
      <MemoryRouter>
        <LeadsPage />
      </MemoryRouter>
    );
    await chooseSelectOption(screen.getByRole('combobox', { name: 'Source' }), /hackernews$/);
    expect(screen.getByText('HNCorp')).toBeTruthy();
    expect(screen.queryByText('Alpha')).toBeNull();
  });

  it('shows the empty note when the selected source has no leads', async () => {
    vi.mocked(useHeliosData).mockReturnValue(contextValue(LEADS, null));
    render(
      <MemoryRouter>
        <LeadsPage />
      </MemoryRouter>
    );
    await chooseSelectOption(screen.getByRole('combobox', { name: 'Source' }), /reddit$/);
    expect(screen.getByText('No reddit leads yet.')).toBeTruthy();
  });
});
