import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PortfolioPage } from './PortfolioPage';
import { usePortfolio, type PortfolioData, type PortfolioHolding } from '../hooks/usePortfolio';

vi.mock('../hooks/usePortfolio', () => ({
  usePortfolio: vi.fn(),
}));

const HOLDINGS: PortfolioHolding[] = [
  {
    ticker: 'GLE',
    name: 'Société Générale',
    shares: 100,
    price: 25.5,
    change_pct: 2.3,
    change_dollar: 57.5,
    total_value: 2550,
    total_pnl: 150,
    unit: 'shares',
    cost_basis: 24,
    cost_value: 2400,
    total_return: 150,
    total_return_pct: 6.25,
  },
  {
    ticker: 'GLD',
    name: 'Gold',
    shares: 10,
    price: 2400,
    change_pct: -1.2,
    change_dollar: -291,
    total_value: 24000,
    total_pnl: -291,
    unit: 'g',
    cost_basis: null,
    cost_value: null,
    total_return: null,
    total_return_pct: null,
  },
];

const DATA: PortfolioData = {
  holdings: HOLDINGS,
  total_value: 26550,
  total_pnl: -141,
  updated_at: '2026-12-15T10:00:00Z',
  market_open: true,
};

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('PortfolioPage', () => {
  it('renders portfolio data and related links', () => {
    vi.mocked(usePortfolio).mockReturnValue({
      data: DATA,
      loading: false,
      error: null,
      refresh: vi.fn(),
    });

    render(
      <MemoryRouter>
        <PortfolioPage />
      </MemoryRouter>
    );

    expect(screen.getByText('Portfolio')).toBeTruthy();
    expect(screen.getByText('Société Générale')).toBeTruthy();
    expect(screen.getByText('Gold')).toBeTruthy();
    expect(screen.getByText('GLE')).toBeTruthy();
    expect(screen.getByText('GLD')).toBeTruthy();

    const link = screen.getByRole('link', { name: 'Architecture' });
    expect(link.getAttribute('href')).toBe('/architecture');
    expect(screen.getByText('+2.30%')).toBeTruthy();
  });

  it('renders the loading state', () => {
    vi.mocked(usePortfolio).mockReturnValue({
      data: null,
      loading: true,
      error: null,
      refresh: vi.fn(),
    });

    render(
      <MemoryRouter>
        <PortfolioPage />
      </MemoryRouter>
    );

    expect(screen.getByText('Loading…')).toBeTruthy();
  });

  it('renders the error state', () => {
    vi.mocked(usePortfolio).mockReturnValue({
      data: null,
      loading: false,
      error: 'boom',
      refresh: vi.fn(),
    });

    render(
      <MemoryRouter>
        <PortfolioPage />
      </MemoryRouter>
    );

    expect(screen.getByText('boom')).toBeTruthy();
  });
});
