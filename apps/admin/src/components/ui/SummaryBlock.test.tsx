import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { SummaryBlock } from './SummaryBlock';

afterEach(cleanup);

describe('SummaryBlock', () => {
  it('renders a labelled section with title and children', () => {
    render(
      <SummaryBlock title="Run summary" id="run-summary">
        <p>All checks passed.</p>
      </SummaryBlock>
    );

    const region = screen.getByRole('region', { name: 'Run summary' });
    expect(region.tagName).toBe('SECTION');
    expect(region.getAttribute('aria-labelledby')).toBe('run-summary');
    expect(screen.getByRole('heading', { name: 'Run summary' }).id).toBe('run-summary');
    expect(within(region).getByText('All checks passed.')).toBeTruthy();
    expect(region.className).toContain('w-full');
    expect(region.className).toContain('max-w-full');
  });

  it('renders item pairs in a definition list', () => {
    render(
      <SummaryBlock
        title="Metrics"
        items={[
          { label: 'Passed', value: 12 },
          { label: 'Status', value: 'Green' },
        ]}
      />
    );

    const terms = screen.getAllByRole('term');
    const definitions = screen.getAllByRole('definition');
    const list = terms[0].closest('dl');
    expect(list).not.toBeNull();
    expect(terms.map((term) => term.textContent)).toEqual(['Passed', 'Status']);
    expect(definitions.map((definition) => definition.textContent)).toEqual(['12', 'Green']);
    expect(list?.className).toContain('grid-cols-1');
    expect(list?.className).toContain('sm:grid-cols-2');
  });

  it('renders optional actions and generated heading id when no id is given', () => {
    render(<SummaryBlock title="Actions" actions={<button type="button">Retry</button>} />);

    const heading = screen.getByRole('heading', { name: 'Actions' });
    expect(heading.id).toMatch(/^summary-block-/);
    expect(screen.getByRole('button', { name: 'Retry' })).toBeTruthy();
    expect(screen.queryByRole('definition')).toBeNull();
  });

  it('omits optional regions when no children, items, or actions are provided', () => {
    const { container } = render(<SummaryBlock title="Empty" className="custom-class" />);

    const section = container.querySelector('section');
    expect(section?.className).toContain('custom-class');
    expect(screen.queryByRole('button')).toBeNull();
    expect(container.querySelector('dl')).toBeNull();
  });
});
