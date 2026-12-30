import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { AlertTriangle } from 'lucide-react';
import { useState } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { Button } from './index';
import { StoryRow } from './StoryRow';

describe('StoryRow render and states', () => {
  afterEach(cleanup);

  it('renders the identifier, title, badges, and right slot for a populated row', () => {
    render(
      <StoryRow
        identifier="COM-7"
        title="Review compliance"
        category="Oracle"
        state="In Progress"
        priority={2}
        agent="macbook"
        labels={['UI']}
        right={<span>Story actions</span>}
      />
    );

    for (const text of [
      'COM-7',
      'Review compliance',
      'Oracle',
      'In Progress',
      'High',
      'macbook',
      'UI',
      'Story actions',
    ]) {
      expect(screen.getByText(text)).toBeTruthy();
    }
  });

  it.each([
    ['completeautomate', 'Complete Automate'],
    ['admin', 'Admin'],
    ['vimalmenon', 'Vimal Menon'],
  ])('shows the story profile badge for %s', (profile, label) => {
    render(
      <StoryRow
        identifier="COM-10"
        title="Profile story"
        state="Backlog"
        labels={['Backend', `profile:${profile}`]}
      />
    );

    expect(screen.getByText(`Profile: ${label}`)).toBeTruthy();
  });

  it('omits the profile badge when the story has no profile label', () => {
    render(<StoryRow identifier="COM-11" title="Untagged story" labels={['Backend']} />);

    expect(screen.queryByText(/^Profile:/)).toBeNull();
  });

  it('shows the loading/in-progress state with an ongoing duration and no completed durations', () => {
    render(
      <StoryRow
        identifier="COM-8"
        title="Started story"
        state="In Progress"
        startedAt="2026-01-10T00:00:00Z"
      />
    );

    expect(screen.getByText('In Progress')).toBeTruthy();
    expect(screen.getByText(/^In progress:/)).toBeTruthy();
    expect(screen.queryByText(/^Total:/)).toBeNull();
    expect(screen.queryByText(/^Worked:/)).toBeNull();
  });

  it('renders the empty state with placeholders and no optional badges or review', () => {
    render(<StoryRow identifier="COM-9" title="Minimal story" />);

    expect(screen.getByText('COM-9')).toBeTruthy();
    expect(screen.getByText('Minimal story')).toBeTruthy();
    expect(screen.getByText('Uncategorised')).toBeTruthy();
    expect(screen.getByText('—', { selector: 'p.text-muted' })).toBeTruthy();
    expect(screen.queryByText('Structure failed')).toBeNull();
    expect(screen.queryByText(/Created by/)).toBeNull();
    expect(screen.queryByText('Apollo review')).toBeNull();
  });

  it('shows an accessible error badge only when the structure check fails', () => {
    const { rerender } = render(
      <StoryRow identifier="COM-10" title="Check structure" structureCompliant={false} />
    );

    const badge = screen.getByText('Structure failed');
    const detail = /story fails the structure check/;
    expect(badge.querySelector('svg[aria-hidden="true"]')).toBeTruthy();
    expect(badge.querySelector('.sr-only')?.textContent).toMatch(detail);

    for (const props of [{ structureCompliant: true }, {}]) {
      rerender(<StoryRow identifier="COM-10" title="Check structure" {...props} />);

      expect(screen.queryByText('Structure failed')).toBeNull();
      expect(screen.queryByText(detail)).toBeNull();
    }
  });
});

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

describe('StoryRow durations', () => {
  afterEach(cleanup);

  it('renders Total and Worked for a completed story', () => {
    render(
      <StoryRow
        identifier="COM-1"
        title="Done story"
        createdAt="2026-01-01T00:00:00Z"
        startedAt="2026-01-02T00:00:00Z"
        completedAt="2026-01-03T00:00:00Z"
      />
    );

    expect(screen.getByText(/Total:/)).toBeTruthy();
    expect(screen.getByText(/Worked:/)).toBeTruthy();
    expect(screen.queryByText(/In progress:/)).toBeNull();
  });

  it('renders In progress for a started story', () => {
    render(
      <StoryRow
        identifier="COM-1"
        title="Started story"
        createdAt="2026-01-01T00:00:00Z"
        startedAt="2026-01-10T00:00:00Z"
      />
    );

    expect(screen.getByText(/In progress:/)).toBeTruthy();
    expect(screen.queryByText(/Total:/)).toBeNull();
  });

  it('renders — for a story with no dates', () => {
    render(<StoryRow identifier="COM-1" title="Undated story" />);

    expect(screen.getByText('—', { selector: 'p.text-muted' })).toBeTruthy();
  });

  it('renders and emphasizes the available date values', () => {
    render(
      <StoryRow
        identifier="COM-1"
        title="Done story"
        createdAt="2026-01-01T00:00:00Z"
        startedAt="2026-01-02T00:00:00Z"
        completedAt="2026-01-03T00:00:00Z"
      />
    );

    for (const date of ['2026-01-01', '2026-01-02', '2026-01-03']) {
      expect(screen.getByText(new Date(`${date}T00:00:00Z`).toLocaleString()).tagName).toBe(
        'STRONG'
      );
    }
  });
});

describe('StoryRow category', () => {
  afterEach(cleanup);

  it('groups category and state with priority', () => {
    render(<StoryRow identifier="COM-1" title="Done story" state="Done" priority={2} />);

    const badges = screen.getByText('Uncategorised').parentElement;
    expect(badges?.contains(screen.getByText('Done'))).toBe(true);
    expect(badges?.contains(screen.getByText('High'))).toBe(true);
  });

  it('renders the category label when category is provided', () => {
    render(<StoryRow identifier="COM-1" title="Oracle story" category="Oracle" />);

    expect(screen.getByText('Oracle')).toBeTruthy();
  });

  it('renders Uncategorised when category is omitted', () => {
    render(<StoryRow identifier="COM-1" title="Uncategorised story" />);

    expect(screen.getByText('Uncategorised')).toBeTruthy();
  });

  it('renders Uncategorised when category is null', () => {
    render(<StoryRow identifier="COM-1" title="Uncategorised story" category={null} />);

    expect(screen.getByText('Uncategorised')).toBeTruthy();
  });
});

describe('StoryRow structure compliance', () => {
  afterEach(cleanup);

  it('renders the shared compliance Badge with visible text, icon, and visually-hidden detail when failing', () => {
    render(<StoryRow identifier="COM-1" title="Broken story" structureCompliant={false} />);

    const badge = screen.getByText('Structure failed').closest('span');
    const detail = screen.getByText(/story fails the structure check/);

    expect(badge?.matches('span.inline-flex.rounded-full.shrink-0.text-badge-danger')).toBe(true);
    expect(badge?.querySelector('svg[aria-hidden="true"]')).toBeTruthy();
    expect(detail.classList.contains('sr-only')).toBe(true);
    expect(badge?.contains(detail)).toBe(true);
    expect(badge?.parentElement).toBe(screen.getByText('Uncategorised').parentElement);
  });

  it('renders a cross-style icon for the failing compliance badge', () => {
    render(<StoryRow identifier="COM-1" title="Broken story" structureCompliant={false} />);

    const badge = screen.getByText('Structure failed').closest('span');
    const icon = badge?.querySelector('svg[aria-hidden="true"]');

    expect(icon?.getAttribute('class')).toContain('lucide-x');
    expect(badge?.classList.contains('shrink-0')).toBe(true);
    expect(screen.getByText(/story fails the structure check/)).toBeTruthy();
  });

  it('renders a check-style icon and passed label for the passing compliance badge', () => {
    render(<StoryRow identifier="COM-1" title="Healthy story" structureCompliant={true} />);

    const badge = screen.getByText('Structure passed').closest('span');
    const detail = screen.getByText(/story passes the structure check/);
    const icon = badge?.querySelector('svg[aria-hidden="true"]');

    expect(badge?.matches('span.inline-flex.rounded-full.shrink-0.text-badge-success')).toBe(true);
    expect(icon?.getAttribute('class')).toContain('lucide-check');
    expect(badge?.classList.contains('shrink-0')).toBe(true);
    expect(detail.classList.contains('sr-only')).toBe(true);
    expect(badge?.contains(detail)).toBe(true);
    expect(screen.queryByText('Structure failed')).toBeNull();
  });

  it('renders no compliance badge icons when structureCompliant is null or undefined', () => {
    for (const props of [{ structureCompliant: null }, {}]) {
      render(<StoryRow identifier="COM-1" title="Unknown story" {...props} />);
      expect(screen.queryByText('Structure passed')).toBeNull();
      expect(screen.queryByText('Structure failed')).toBeNull();
      cleanup();
    }
  });

  it.each([{ structureCompliant: true }, { structureCompliant: null }, {}])(
    'omits the compliance Badge when structureCompliant is true, null, or undefined (%j)',
    (props) => {
      render(
        <StoryRow identifier="COM-1" title="Story" category="Oracle" state="Done" {...props} />
      );

      expect(screen.queryByText('Structure failed')).toBeNull();
      expect(screen.queryByText(/story fails the structure check/)).toBeNull();
      expect(screen.getByText('Oracle')).toBeTruthy();
      expect(screen.getByText('Done')).toBeTruthy();
    }
  );
});

describe('StoryRow creator', () => {
  afterEach(cleanup);

  it('groups the creator badge with state and priority', () => {
    render(<StoryRow identifier="COM-1" title="T" state="Todo" priority={2} createdBy="elara" />);

    const badges = screen.getByText('Created by elara').parentElement;
    expect(badges?.contains(screen.getByText('Todo'))).toBe(true);
    expect(badges?.contains(screen.getByText('High'))).toBe(true);
  });

  it.each([{}, { createdBy: null }, { createdBy: '' }])('omits an empty creator (%j)', (props) => {
    render(<StoryRow identifier="COM-1" title="T" {...props} />);

    expect(screen.queryByText(/Created by/)).toBeNull();
  });
});

describe('StoryRow responsive classes', () => {
  afterEach(cleanup);

  it('applies responsive wrapping classes to the title, row, and left slot', () => {
    render(<StoryRow identifier="COM-1" title="T" left={<span>Rank</span>} />);

    const identifier = screen.getByText('COM-1');
    const title = identifier.parentElement;
    const row = identifier.closest('div.flex');

    expect(screen.getByText('Rank').parentElement?.matches('.min-w-0.shrink-0')).toBe(true);
    expect(identifier.className).toContain('break-all');
    expect(screen.getByText('T', { selector: 'span' }).className).toContain('break-words');
    expect(title?.className).toContain('min-w-0');
    expect(title?.className).toContain('break-words');
    for (const name of ['flex-col', '@sm:flex-row', 'flex-wrap', 'min-w-0', 'break-words']) {
      expect(row?.classList.contains(name)).toBe(true);
    }
  });

  it('gives StoryRow badges wrap classes instead of shrink-0', () => {
    const { container } = render(
      <StoryRow
        identifier="COM-1"
        title="T"
        state="Done"
        priority={2}
        createdBy="elara"
        category="Product Owner"
        agent="homelab"
        labels={['UI']}
        description={'## Apollo review\n\nReady'}
        createdAt="2026-01-01T00:00:00Z"
        startedAt="2026-01-02T00:00:00Z"
        completedAt="2026-01-03T00:00:00Z"
      />
    );

    for (const text of [
      'Product Owner',
      'Done',
      'High',
      'homelab',
      'Created by elara',
      'UI',
      'Apollo review',
    ]) {
      const { className } = screen.getByText(text);
      expect(className).not.toContain('shrink-0');
      expect(className).toContain('max-w-full');
      expect(className).toContain('wrap-anywhere');
    }

    expect(container.querySelector('.truncate, span.shrink-0')).toBeNull();
  });

  it('renders the flex container layout with no bare grid-cols-[2-9] classes (no grid wrapper exists)', () => {
    const { container } = render(
      <StoryRow
        identifier="COM-1"
        title="T"
        state="Done"
        priority={2}
        createdBy="elara"
        category="Product Owner"
        structureCompliant={false}
        epic="COM-0"
        agent="homelab"
        labels={['UI']}
        description={'## Apollo review\n\nReady'}
        createdAt="2026-01-01T00:00:00Z"
        startedAt="2026-01-02T00:00:00Z"
        completedAt="2026-01-03T00:00:00Z"
        left={<span>Rank</span>}
        right={<span>Slot</span>}
      />
    );

    const root = container.firstElementChild;
    const elements = root ? [root, ...root.querySelectorAll('*')] : [];
    const allClasses = elements.flatMap((el) => [...el.classList]);

    expect(allClasses.filter((name) => /^grid-cols-[2-9]$/.test(name))).toEqual([]);
    expect(
      container.querySelector(
        '.grid-cols-2, .grid-cols-3, .grid-cols-4, .grid-cols-5, .grid-cols-6, .grid-cols-7, .grid-cols-8, .grid-cols-9'
      )
    ).toBeNull();

    expect(allClasses.some((name) => name === 'grid')).toBe(false);
    for (const name of ['@container', 'w-full', 'min-w-0']) {
      expect(root?.classList.contains(name)).toBe(true);
    }

    const row = screen.getByText('COM-1').closest('div.flex');
    for (const name of ['flex-col', '@sm:flex-row', 'flex-wrap', 'min-w-0', 'break-words']) {
      expect(row?.classList.contains(name)).toBe(true);
    }
    expect(
      allClasses.filter((name) =>
        /^(?:grid-cols|sm:grid-cols|md:grid-cols|lg:grid-cols)-/.test(name)
      )
    ).toEqual([]);
  });
});

describe('StoryRow agent', () => {
  afterEach(cleanup);

  it('renders homelab when agent is homelab', () => {
    render(<StoryRow identifier="COM-1" title="T" agent="homelab" />);

    expect(screen.getByText('homelab')).toBeTruthy();
  });

  it('renders macbook when agent is macbook', () => {
    render(<StoryRow identifier="COM-1" title="T" agent="macbook" />);

    expect(screen.getByText('macbook')).toBeTruthy();
  });

  it('renders other when agent is other', () => {
    render(<StoryRow identifier="COM-1" title="T" agent="other" />);

    expect(screen.getByText('other')).toBeTruthy();
  });

  it('omits the agent badge when agent is not passed', () => {
    render(<StoryRow identifier="COM-1" title="T" />);

    expect(screen.queryByText('homelab')).toBeNull();
  });
});

describe('StoryRow slots: interaction and accessibility', () => {
  afterEach(cleanup);

  function DetailsStory({ keyboard = false }: { keyboard?: boolean }) {
    const [expanded, setExpanded] = useState(false);
    const toggle = () => setExpanded((value) => !value);

    // The shared Button does not forward aria-expanded.
    return (
      <>
        <StoryRow
          identifier="COM-1"
          title="Interactive story"
          right={
            <button
              type="button"
              aria-label={
                keyboard ? 'Toggle details' : expanded ? 'Hide story details' : 'Show story details'
              }
              aria-expanded={expanded}
              onClick={toggle}
              onKeyDown={
                keyboard
                  ? (event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        toggle();
                      }
                    }
                  : undefined
              }
            >
              {keyboard ? 'Toggle' : expanded ? 'Hide details' : 'Show details'}
            </button>
          }
        />
        {expanded && <p>Story details panel</p>}
      </>
    );
  }

  it('toggles the details panel when the slot button is clicked', () => {
    render(<DetailsStory />);

    const show = screen.getByRole('button', { name: 'Show story details' });
    expect(screen.queryByText('Story details panel')).toBeNull();
    expect(show.getAttribute('aria-expanded')).toBe('false');

    fireEvent.click(show);
    const hide = screen.getByRole('button', { name: 'Hide story details' });
    expect(screen.getByText('Story details panel')).toBeTruthy();
    expect(hide.getAttribute('aria-expanded')).toBe('true');

    fireEvent.click(hide);
    expect(screen.queryByText('Story details panel')).toBeNull();
    expect(
      screen.getByRole('button', { name: 'Show story details' }).getAttribute('aria-expanded')
    ).toBe('false');
  });

  it('is keyboard operable with Enter and Space on an interactive slot control', () => {
    render(<DetailsStory keyboard />);

    const button = screen.getByRole('button', { name: 'Toggle details' });
    button.focus();
    fireEvent.keyDown(button, { key: 'Enter' });
    expect(screen.getByText('Story details panel')).toBeTruthy();
    expect(button.getAttribute('aria-expanded')).toBe('true');

    fireEvent.keyDown(button, { key: ' ' });
    expect(screen.queryByText('Story details panel')).toBeNull();
    expect(button.getAttribute('aria-expanded')).toBe('false');
  });

  it('accepts an icon-only slot control with an ARIA accessible name and keeps decorative icons aria-hidden', () => {
    render(
      <StoryRow
        identifier="COM-1"
        title="Broken story"
        structureCompliant={false}
        right={
          <Button variant="outline" size="sm" aria-label="Open structure hints">
            <AlertTriangle aria-hidden="true" className="h-3 w-3" />
          </Button>
        }
      />
    );

    const button = screen.getByRole('button', { name: 'Open structure hints' });
    const badge = screen.getByText('Structure failed');
    const detail = screen.getByText(/story fails the structure check/);
    expect(button.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
    expect(badge.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
    expect(badge.contains(detail)).toBe(true);
    expect(detail.classList.contains('sr-only')).toBe(true);
  });

  it('renders shared Button slot controls with the min-h-11 touch-target class', () => {
    const { container } = render(
      <StoryRow
        identifier="COM-1"
        title="Interactive story"
        left={<Button>Change rank</Button>}
        right={<Button aria-label="Open structure hints">Open</Button>}
      />
    );

    for (const name of ['Change rank', 'Open structure hints']) {
      expect(screen.getByRole('button', { name }).classList.contains('min-h-11')).toBe(true);
    }
    expect(container.querySelector('.h-8, .h-9, .max-h-8, .max-h-9, .overflow-hidden')).toBeNull();
  });

  it('renders a semantic title paragraph and groups noninteractive badges', () => {
    render(
      <StoryRow
        identifier="COM-1"
        title="Add dark mode"
        category="Oracle"
        state="Done"
        priority={2}
      />
    );

    const title = screen.getByText(/Add dark mode/).closest('p');
    expect(title?.textContent).toMatch(/COM-1.*Add dark mode/);

    const group = screen.getByText('Oracle').parentElement;
    expect(group?.matches('.flex.flex-wrap')).toBe(true);
    for (const text of ['Oracle', 'Done', 'High']) {
      const badge = screen.getByText(text);
      expect(badge.parentElement).toBe(group);
      expect(badge.matches('span:not([role]):not([tabindex])')).toBe(true);
    }
  });
});

describe('StoryRow accessibility contract', () => {
  afterEach(cleanup);

  const longTitle =
    'Investigate intermittent login redirect loop when the compliance report payload is unusually long and needs wrapping';

  it('keeps the row presentational and exposes the full non-truncated identifier and title text', () => {
    const { container } = render(
      <StoryRow
        identifier="COM-77"
        title={longTitle}
        state="In Progress"
        priority={2}
        category="Oracle"
        structureCompliant={false}
        createdBy="elara"
      />
    );

    const root = container.firstElementChild as HTMLElement;
    expect(root.tagName).toBe('DIV');
    expect(root.getAttribute('role')).toBeNull();
    expect(root.hasAttribute('tabindex')).toBe(false);

    const titleSpan = screen.getByText(longTitle, { selector: 'span' });
    expect(titleSpan.textContent).toBe(longTitle);
    expect(titleSpan.classList.contains('break-words')).toBe(true);
    expect(titleSpan.getAttribute('aria-hidden')).toBeNull();

    const identifier = screen.getByText('COM-77');
    expect(identifier.textContent).toBe('COM-77');
    const paragraph = identifier.parentElement;
    expect(paragraph?.textContent).toContain(longTitle);

    expect(container.querySelector('.truncate, .text-ellipsis')).toBeNull();
    const elements = [root, ...root.querySelectorAll('*')];
    const truncated = elements.filter(
      (element) =>
        element.classList.contains('truncate') || element.classList.contains('text-ellipsis')
    );
    expect(truncated).toEqual([]);
  });

  it('renders as a native button with an accessible name containing the full title when hosted in a row button', () => {
    render(
      <button type="button" aria-expanded={false}>
        <StoryRow
          identifier="COM-78"
          title="Long active work story title that wraps at 375px"
          state="In Progress"
          priority={1}
          createdBy="elara"
        />
      </button>
    );

    const row = screen.getByRole('button', {
      name: /COM-78.*Long active work story title that wraps at 375px/,
    });
    expect(row.tagName).toBe('BUTTON');
    expect(row.getAttribute('aria-expanded')).toBe('false');
    expect(row.getAttribute('aria-label')).toBeNull();
    expect(row.textContent).toContain('Long active work story title that wraps at 375px');
    expect(within(row).getByText('COM-78').textContent).toBe('COM-78');
  });

  it('renders as a native link with an accessible name containing the full title when hosted in an anchor', () => {
    render(
      <a href="/stories/COM-79">
        <StoryRow
          identifier="COM-79"
          title="Linked story title with full accessible text"
          state="Done"
          priority={3}
        />
      </a>
    );

    const link = screen.getByRole('link', {
      name: /COM-79.*Linked story title with full accessible text/,
    });
    expect(link.tagName).toBe('A');
    expect(link.getAttribute('href')).toBe('/stories/COM-79');
    expect(link.textContent).toContain('Linked story title with full accessible text');
    expect(link.querySelector('.truncate, .text-ellipsis')).toBeNull();
  });
  it('shows grooming_started_at and grooming_completed_at when present', () => {
    render(
      <StoryRow
        identifier="COM-80"
        title="Grooming story"
        state="Grooming"
        groomingStartedAt="2026-12-18T01:00:00Z"
        groomingCompletedAt="2026-12-18T02:00:00Z"
      />
    );

    expect(screen.getByText(/Grooming started/)).toBeTruthy();
    expect(screen.getByText(/Grooming completed/)).toBeTruthy();
  });

  it('renders nothing for missing grooming timestamps instead of placeholder text', () => {
    render(
      <StoryRow
        identifier="COM-81"
        title="Grooming story without timestamps"
        state="Grooming"
        groomingStartedAt={null}
        groomingCompletedAt={null}
      />
    );

    expect(screen.queryByText(/Grooming started/)).toBeNull();
    expect(screen.queryByText(/Grooming completed/)).toBeNull();
    expect(screen.queryByText(/Grooming started: —/)).toBeNull();
  });
});
