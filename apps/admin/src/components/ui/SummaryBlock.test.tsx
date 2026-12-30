import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { SummaryBlock } from './SummaryBlock';

afterEach(cleanup);

describe('SummaryBlock', () => {
  it('renders a semantic section, heading and item definition list', () => {
    render(
      <SummaryBlock
        title="Run summary"
        items={[
          { label: 'Passed', value: 12 },
          { label: 'Failed', value: 1 },
        ]}
      />
    );

    const region = screen.getByRole('region', { name: 'Run summary' });
    expect(region.className).toContain('w-full');
    expect(region.className).toContain('max-w-full');
    expect(screen.getByRole('heading', { level: 3, name: 'Run summary' })).toBeTruthy();
    expect(within(region).getAllByRole('definition')).toHaveLength(2);
    expect(region.querySelector('dl')).toBeTruthy();
    expect(screen.getByText('Passed')).toBeTruthy();
    expect(screen.getByText('12')).toBeTruthy();
    expect(screen.getByText('Failed')).toBeTruthy();
    expect(screen.getByText('1')).toBeTruthy();
  });

  it('renders optional children and actions with a min-h-11 touch container', () => {
    render(
      <SummaryBlock title="Details" className="mt-4" actions={<button type="button">Open</button>}>
        <p>Extra content</p>
      </SummaryBlock>
    );

    expect(screen.getByText('Extra content')).toBeTruthy();
    const action = screen.getByRole('button', { name: 'Open' });
    expect(action.closest('.min-h-11')).toBeTruthy();
    expect(screen.getByRole('region', { name: 'Details' }).className).toContain('mt-4');
  });
});
