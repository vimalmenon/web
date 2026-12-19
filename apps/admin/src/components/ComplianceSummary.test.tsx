import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getStoryStructureCompliance } from '../lib/helios';
import { ComplianceSummary } from './ComplianceSummary';

vi.mock('../lib/helios');

const getCompliance = vi.mocked(getStoryStructureCompliance);
const compliance = { total: 10, missing_acceptance_criteria: 3, unparented: 0 };

afterEach(cleanup);

describe('ComplianceSummary', () => {
  it('shows the counts in responsive cards and an accessible detail table', async () => {
    getCompliance.mockResolvedValue(compliance);
    render(<ComplianceSummary />);

    const region = screen.getByRole('region', { name: 'Story structure compliance' });
    expect(within(region).getByRole('heading', { level: 2 }).textContent).toBe(
      'Story structure compliance'
    );
    const totalLabel = await within(region).findByText('Stories checked');
    const grid = totalLabel.closest('.grid');
    expect(Array.from(grid?.classList ?? [])).toEqual(
      expect.arrayContaining(['grid-cols-1', 'sm:grid-cols-2', 'lg:grid-cols-3'])
    );
    expect(totalLabel.parentElement?.textContent).toBe('Stories checked10');
    const missing = within(region).getByRole('heading', { name: 'Missing acceptance criteria' });
    const unparented = within(region).getByRole('heading', { name: 'Unparented stories' });
    expect(missing.nextElementSibling?.textContent).toBe('3');
    expect(missing.nextElementSibling?.classList.contains('border-warning')).toBe(true);
    expect(unparented.nextElementSibling?.textContent).toBe('0');
    expect(unparented.nextElementSibling?.classList.contains('border-border')).toBe(true);

    const table = within(region).getByRole('table', { name: 'Compliance detail' });
    expect(table.closest('.overflow-x-auto')).not.toBeNull();
    expect(
      within(table)
        .getAllByRole('columnheader')
        .map((cell) => cell.textContent)
    ).toEqual(['Check', 'Stories affected']);
    expect(within(table).getByRole('row', { name: 'Missing acceptance criteria 3' })).toBeTruthy();
    expect(within(table).getByRole('row', { name: 'Unparented stories 0' })).toBeTruthy();
  });

  it('shows an unavailable note and retries the request', async () => {
    getCompliance.mockClear().mockResolvedValueOnce('unknown').mockResolvedValueOnce(compliance);
    render(<ComplianceSummary />);

    const alert = await screen.findByRole('alert');
    expect(within(alert).getByText('Story structure compliance is unavailable.')).toBeTruthy();
    fireEvent.click(within(alert).getByRole('button', { name: 'Retry' }));

    expect(await screen.findByText('Stories checked')).toBeTruthy();
    expect(getCompliance).toHaveBeenCalledTimes(2);
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('shows two skeleton rows while the request is pending', async () => {
    getCompliance.mockReturnValue(new Promise(() => {}));
    render(<ComplianceSummary />);

    const status = await screen.findByRole('status', {
      name: 'Loading story structure compliance',
    });
    expect(status.closest('.rounded-card')).not.toBeNull();
    expect(status.querySelectorAll('.animate-pulse')).toHaveLength(2);
    expect(screen.queryByRole('table')).toBeNull();
  });
});
