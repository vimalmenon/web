import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { StoryRow } from '../components/ui/StoryRow';
import { Badge } from './uiBarrel';

afterEach(cleanup);

describe('compliance status badges — text queries', () => {
  it('queries the failing structure-compliance Badge by text and asserts its expected status label', () => {
    render(<StoryRow identifier="COM-7" title="Failing story" structureCompliant={false} />);
    render(<Badge>Reference badge</Badge>);

    const badge = screen.getByText('Structure failed');
    expect(badge.textContent).toMatch(/Structure failed/);
    expect(badge.textContent).toMatch(/story fails the structure check/);
    expect(badge.tagName).toBe('SPAN');
    expect(badge.querySelector('svg[aria-hidden="true"]')).toBeTruthy();

    for (const element of [badge, screen.getByText('Reference badge')]) {
      expect([...element.classList]).toEqual(
        expect.arrayContaining(['inline-flex', 'rounded-full'])
      );
    }
  });

  it('renders shared Badge labels for status, priority, and category queried by text', () => {
    render(
      <StoryRow
        identifier="COM-8"
        title="Status story"
        state="In Progress"
        priority={2}
        category="Oracle"
      />
    );

    for (const label of ['In Progress', 'High', 'Oracle']) {
      const badge = screen.getByText(label);
      expect(badge.tagName).toBe('SPAN');
      expect(badge.textContent).toBe(label);
    }
    expect(screen.getByText('COM-8')).toBeTruthy();
    const title = screen.getByText('Status story');
    expect(title).toBeTruthy();
    expect([...title.classList]).toContain('break-words');
  });

  it('omits the compliance Badge label when the story passes the structure check', () => {
    const story = { identifier: 'COM-9', title: 'Passing story' };
    const { rerender } = render(<StoryRow {...story} structureCompliant={false} />);

    rerender(<StoryRow {...story} structureCompliant={true} />);
    expect(screen.queryByText('Structure failed')).toBeNull();
    expect(screen.getByText(story.title)).toBeTruthy();

    rerender(<StoryRow {...story} />);
    expect(screen.queryByText('Structure failed')).toBeNull();
    expect(screen.getByText(story.title)).toBeTruthy();
  });
});
