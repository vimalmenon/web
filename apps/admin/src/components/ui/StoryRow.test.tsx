import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { StoryRow } from './StoryRow';

describe('StoryRow', () => {
  afterEach(cleanup);

  it('renders the Apollo review block when the description contains one', () => {
    render(
      <StoryRow
        identifier="COM-1"
        title="Add dark mode"
        description={'Add a toggle.\n\n## Apollo review\n\n**Feasibility:** high\n**Risk:** low'}
      />
    );

    expect(screen.getByText('Apollo review')).toBeTruthy();
    expect(screen.getByText(/Feasibility:/)).toBeTruthy();
  });

  it('does not render the Apollo review block when the description has none', () => {
    render(
      <StoryRow identifier="COM-2" title="Fix login" description="Just a plain description." />
    );

    expect(screen.queryByText('Apollo review')).toBeNull();
  });

  it('does not render the Apollo review block when description is absent', () => {
    render(<StoryRow identifier="COM-3" title="No desc" />);

    expect(screen.queryByText('Apollo review')).toBeNull();
  });
});
