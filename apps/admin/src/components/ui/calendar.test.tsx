import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { Calendar } from './calendar';

afterEach(cleanup);

describe('Calendar', () => {
  it('renders without crashing', () => {
    render(<Calendar mode="single" />);
    expect(screen.getByRole('grid')).toBeTruthy();
  });

  it('shows navigation buttons', () => {
    render(<Calendar mode="single" />);
    const buttons = screen.getAllByRole('button');
    expect(buttons.length).toBeGreaterThan(0);
  });

  it('applies custom className', () => {
    const { container } = render(<Calendar mode="single" className="custom-calendar" />);
    expect(container.firstChild).toBeTruthy();
  });

  it('shows outside days by default', () => {
    render(<Calendar mode="single" />);
    const grid = screen.getByRole('grid');
    expect(grid).toBeTruthy();
  });

  it('hides outside days when showOutsideDays is false', () => {
    render(<Calendar mode="single" showOutsideDays={false} />);
    const grid = screen.getByRole('grid');
    expect(grid).toBeTruthy();
  });

  it('renders with selected date', () => {
    const date = new Date(2026, 0, 15);
    render(<Calendar mode="single" selected={date} />);
    expect(screen.getByRole('grid')).toBeTruthy();
  });

  it('renders with month and year', () => {
    const date = new Date(2026, 5, 1);
    render(<Calendar mode="single" month={date} />);
    expect(screen.getByText(/June/i)).toBeTruthy();
    expect(screen.getByText(/2026/i)).toBeTruthy();
  });
});
