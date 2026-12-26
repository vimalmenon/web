import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import StatCard from './StatCard';

afterEach(cleanup);

describe('StatCard', () => {
  it('renders title, value, and interval', () => {
    render(
      <StatCard
        title="Active stories"
        value="42"
        interval="last 7 days"
        trend="up"
        data={[1, 2, 3]}
      />
    );
    expect(screen.getByRole('heading', { name: 'Active stories' })).toBeTruthy();
    expect(screen.getByText('42')).toBeTruthy();
    expect(screen.getByText('last 7 days')).toBeTruthy();
  });

  it('shows up trend badge', () => {
    render(<StatCard title="A" value="1" interval="today" trend="up" data={[1, 2]} />);
    expect(screen.getByText('+25%')).toBeTruthy();
  });

  it('shows down trend badge', () => {
    render(<StatCard title="A" value="1" interval="today" trend="down" data={[1, 2]} />);
    expect(screen.getByText('-25%')).toBeTruthy();
  });

  it('shows neutral trend badge', () => {
    render(<StatCard title="A" value="1" interval="today" trend="neutral" data={[1, 2]} />);
    expect(screen.getByText('+5%')).toBeTruthy();
  });

  it('renders sparkline when data has at least 2 points', () => {
    const { container } = render(
      <StatCard title="A" value="1" interval="today" trend="up" data={[1, 2, 3]} />
    );
    const svg = container.querySelector('svg');
    expect(svg).toBeTruthy();
  });

  it('does not render sparkline when data has fewer than 2 points', () => {
    const { container } = render(
      <StatCard title="A" value="1" interval="today" trend="neutral" data={[1]} />
    );
    const svg = container.querySelector('svg');
    expect(svg).toBeNull();
  });

  it('handles flat data points', () => {
    const { container } = render(
      <StatCard title="A" value="1" interval="today" trend="neutral" data={[5, 5, 5]} />
    );
    const svg = container.querySelector('svg');
    expect(svg).toBeTruthy();
  });
});
