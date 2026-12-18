import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import type { ScopeAllocations, ScopeQuotaResponse } from '../lib/oracle';
import ScopeQuotaSummary from './ScopeQuotaSummary';

const allocations: ScopeAllocations = {
  admin: 20,
  vimalmenon: 30,
  completeautomate: 50,
};

const quota: ScopeQuotaResponse = {
  window_days: 30,
  tolerance_pct: 10,
  total_stories: 10,
  profiles: [
    {
      name: 'admin',
      target_pct: 20,
      actual_pct: 30,
      actual_count: 3,
      delta_pct: 10,
      on_target: false,
    },
    {
      name: 'vimalmenon',
      target_pct: 30,
      actual_pct: 18.9,
      actual_count: 1,
      delta_pct: -11.1,
      on_target: true,
    },
    {
      name: 'completeautomate',
      target_pct: 50,
      actual_pct: 51.1,
      actual_count: 6,
      delta_pct: 1.1,
      on_target: true,
    },
  ],
  untagged_count: 1,
  untagged_pct: 10,
};

afterEach(cleanup);

describe('ScopeQuotaSummary', () => {
  it('renders quota lines, flags, and an untagged remainder', () => {
    render(<ScopeQuotaSummary allocations={allocations} quota={quota} />);

    expect(screen.getByRole('heading', { name: 'Allocation quota (last 30 days)' })).toBeTruthy();
    expect(screen.getByText('Target 20% · Actual 30% · 3 stories')).toBeTruthy();
    expect(screen.getByText('Target 30% · Actual 18.9% · 1 story')).toBeTruthy();
    expect(screen.getByText('Target 50% · Actual 51.1% · 6 stories')).toBeTruthy();
    expect(screen.getAllByText('On target')).toHaveLength(2);
    expect(screen.getByText('Off target')).toBeTruthy();
    expect(screen.getByText('Untagged 10% (1 story)')).toBeTruthy();
    expect(screen.getByText('Based on 10 open stories in the last 30 days.')).toBeTruthy();
  });

  it('hides the untagged remainder when there are no untagged stories', () => {
    render(
      <ScopeQuotaSummary
        allocations={allocations}
        quota={{ ...quota, untagged_count: 0, untagged_pct: 0 }}
      />
    );

    expect(screen.queryByText(/Untagged/)).toBeNull();
  });

  it('lays out quota items in a responsive grid without fixed widths', () => {
    render(<ScopeQuotaSummary allocations={allocations} quota={quota} />);

    const section = screen.getByRole('region', { name: 'Allocation quota (last 30 days)' });
    const list = within(section).getByRole('list');
    expect(Array.from(list.classList)).toEqual(
      expect.arrayContaining(['grid', 'grid-cols-1', 'sm:grid-cols-2', 'lg:grid-cols-3'])
    );
    for (const item of within(list).getAllByRole('listitem')) {
      expect(Array.from(item.classList)).toEqual(
        expect.arrayContaining(['min-w-0', 'break-words'])
      );
    }
    for (const element of section.querySelectorAll('[class]')) {
      expect(element.getAttribute('class')).not.toMatch(/\b(?:min-)?w-\[\d/);
    }
  });

  it('shows the tolerance returned by the quota response', () => {
    render(<ScopeQuotaSummary allocations={allocations} quota={{ ...quota, tolerance_pct: 5 }} />);

    expect(screen.getByText('Flag tolerance: ±5pt')).toBeTruthy();
  });

  it('renders loading state', () => {
    render(<ScopeQuotaSummary allocations={allocations} quota={null} loading />);

    expect(screen.getByRole('heading', { name: 'Allocation quota' })).toBeTruthy();
    expect(screen.getByText('Loading')).toBeTruthy();
  });

  it('renders an unavailable note when quota is null', () => {
    render(<ScopeQuotaSummary allocations={allocations} quota={null} />);

    expect(screen.getByText('Actual allocation share is unavailable right now.')).toBeTruthy();
  });

  it('is read-only', () => {
    render(<ScopeQuotaSummary allocations={allocations} quota={quota} />);

    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(screen.queryByRole('spinbutton')).toBeNull();
    expect(screen.queryByRole('combobox')).toBeNull();
    expect(screen.queryByRole('link')).toBeNull();
  });
});
