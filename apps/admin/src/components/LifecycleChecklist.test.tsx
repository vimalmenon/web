import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { STORY_STATE, type LifecycleStory } from '../lib/storyStates';
import LifecycleChecklist, { focusLifecycleFixTarget } from './LifecycleChecklist';

const completeStory = {
  state: STORY_STATE.DONE,
  acceptance_criteria: ['Verify the result'],
  parent: 'COM-7000',
  created_by: 'admin',
  started_at: '2026-12-20T10:00:00Z',
  completed_at: '2026-12-21T10:00:00Z',
} satisfies LifecycleStory;

const fixCases = [
  ['Acceptance criteria present', 'acceptance_criteria', 'Add acceptance criteria'],
  ['Parent main-story assigned', 'parent', 'Assign parent main-story'],
  ['Valid v2 state', 'state', 'Set valid state'],
  ['Created-by populated', 'created_by', 'Set created by'],
  ['Pickup timestamp when In Review', 'started_at', 'Set pickup timestamp'],
  ['Finish timestamp when Done', 'completed_at', 'Set finish timestamp'],
] as const;

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('LifecycleChecklist', () => {
  it('shows the overall success and six passing rows with status glyphs', () => {
    render(<LifecycleChecklist story={completeStory} gates={null} />);

    const card = screen.getByRole('region', { name: 'Lifecycle v2' });
    const heading = within(card).getByRole('heading', { name: 'Lifecycle v2', level: 2 });
    const header = within(heading.parentElement!);
    const overall = header.getByText('Pass');
    expect(overall.classList.contains('border-success')).toBe(true);
    expect(overall.textContent).toBe('✓ Pass');
    expect(header.getByText('6 of 6 gates passing')).toBeTruthy();
    expect(header.queryByText('All gates passing')).toBeNull();
    expect(within(card).getByText('All gates passing')).toBeTruthy();
    const rows = within(card).getAllByRole('listitem');
    expect(rows).toHaveLength(6);
    for (const row of rows) {
      const badge = within(row).getByText('Pass');
      expect(badge.classList.contains('border-success')).toBe(true);
      expect(within(badge).getByText('✓').getAttribute('aria-hidden')).toBe('true');
    }
    expect(within(card).queryByRole('button')).toBeNull();
  });

  it.each(fixCases)('shows and routes the fix for %s', (label, fixTarget, fixLabel) => {
    const onFix = vi.fn();
    const state = fixTarget === 'started_at' ? STORY_STATE.IN_REVIEW : STORY_STATE.DONE;
    const story = { ...completeStory, state, [fixTarget]: null };
    render(<LifecycleChecklist story={story} onFix={onFix} />);

    const row = screen.getByRole('listitem', { name: `${label} failing — fix ${fixTarget}` });
    const badge = within(row).getByText('Fail');
    expect(badge.classList.contains('border-danger')).toBe(true);
    expect(within(badge).getByText('✕').getAttribute('aria-hidden')).toBe('true');
    expect(screen.getByText('5 of 6 gates passing')).toBeTruthy();
    expect(screen.getAllByText('Fail')).toHaveLength(2);
    expect(screen.queryByText('All gates passing')).toBeNull();
    const button = within(row).getByRole<HTMLButtonElement>('button', { name: fixLabel });
    expect(button.textContent).toBe(fixLabel);
    expect(button.tagName).toBe('BUTTON');
    expect(button.type).toBe('button');
    expect(button.closest('a')).toBeNull();
    expect(button.hasAttribute('href')).toBe(false);
    expect([...button.classList]).toEqual(
      expect.arrayContaining([
        'min-h-11',
        'w-full',
        'sm:w-auto',
        'focus-visible:outline',
        'focus-visible:outline-2',
        'focus-visible:outline-offset-2',
        'focus-visible:outline-primary',
      ])
    );
    expect(button.disabled).toBe(false);
    expect(button.tabIndex).toBe(0);
    button.focus();
    expect(document.activeElement).toBe(button);
    fireEvent.click(button);
    expect(onFix).toHaveBeenCalledExactlyOnceWith(fixTarget);
    expect(document.activeElement).toBe(button);
  });

  it('keeps all six fix buttons keyboard-focusable in gate order', () => {
    const gates = fixCases.map(([label, fixTarget]) => ({
      key: fixTarget,
      label,
      passed: false,
      fixTarget,
    }));
    render(<LifecycleChecklist gates={gates} />);

    expect(screen.getAllByRole('listitem')).toHaveLength(6);
    const buttons = screen.getAllByRole<HTMLButtonElement>('button');
    expect(buttons).toHaveLength(6);
    const labels = buttons.map((button) => button.getAttribute('aria-label'));
    expect(labels).toEqual(fixCases.map(([, , fixLabel]) => fixLabel));
    expect(new Set(labels).size).toBe(6);

    for (const button of buttons) {
      expect(button.tagName).toBe('BUTTON');
      expect(button.disabled).toBe(false);
      expect(button.tabIndex).toBe(0);
      button.focus();
      expect(document.activeElement).toBe(button);
    }
  });

  it('focuses the acceptance criteria textarea by field id without navigating', () => {
    const onFix = vi.fn();
    const { container } = render(
      <>
        <textarea id="acceptance-criteria-COM-7000" />
        <div data-lifecycle-target="acceptance_criteria" tabIndex={-1} />
        <LifecycleChecklist
          story={{ ...completeStory, identifier: 'COM-7000', acceptance_criteria: null }}
          onFix={onFix}
        />
      </>
    );
    const textarea = screen.getByRole('textbox');
    const focus = vi.spyOn(textarea, 'focus');
    textarea.scrollIntoView = vi.fn();

    fireEvent.click(screen.getByRole('button', { name: 'Add acceptance criteria' }));

    expect(document.activeElement).toBe(textarea);
    expect(focus).toHaveBeenCalledExactlyOnceWith({ preventScroll: true });
    expect(textarea.scrollIntoView).toHaveBeenCalledExactlyOnceWith({
      block: 'center',
      behavior: 'smooth',
    });
    expect(onFix).toHaveBeenCalledExactlyOnceWith('acceptance_criteria');
    expect(container.querySelector('a')).toBeNull();
  });

  it.each(fixCases)('focuses and scrolls the marker for %s', (_, fixTarget, fixLabel) => {
    const { container } = render(
      <>
        <div data-lifecycle-target={fixTarget} />
        <LifecycleChecklist
          story={{ ...completeStory, identifier: 'COM-7000' }}
          gates={[{ key: 'g', label: 'Gate', passed: false, fixTarget }]}
        />
      </>
    );
    const target = container.querySelector<HTMLElement>('[data-lifecycle-target]')!;
    const focus = vi.spyOn(target, 'focus');
    target.scrollIntoView = vi.fn();

    fireEvent.click(screen.getByRole('button', { name: fixLabel }));

    expect(document.activeElement).toBe(target);
    expect(focus).toHaveBeenCalledExactlyOnceWith({ preventScroll: true });
    expect(target.scrollIntoView).toHaveBeenCalledExactlyOnceWith({
      block: 'center',
      behavior: 'smooth',
    });
    expect(focusLifecycleFixTarget(fixTarget)).toBe(true);
  });

  it('falls back to the story-details marker when no specific target exists', () => {
    render(
      <>
        <div data-lifecycle-target="story-details" tabIndex={-1}>
          Story details
        </div>
        <LifecycleChecklist
          gates={[{ key: 'g', label: 'Gate', passed: false, fixTarget: 'unmatched' }]}
        />
      </>
    );
    const details = screen.getByText('Story details');
    details.scrollIntoView = vi.fn();

    fireEvent.click(screen.getByRole('button', { name: 'Fix unmatched' }));

    expect(document.activeElement).toBe(details);
    expect(details.scrollIntoView).toHaveBeenCalledExactlyOnceWith({
      block: 'center',
      behavior: 'smooth',
    });
  });

  it('returns false when no target markers exist', () => {
    expect(focusLifecycleFixTarget('missing')).toBe(false);
  });

  it.each([
    [STORY_STATE.IN_REVIEW, 'Pickup timestamp when In Review'],
    [STORY_STATE.DONE, 'Finish timestamp when Done'],
  ])('passes the conditional timestamp gate in %s when present', (state, label) => {
    render(<LifecycleChecklist story={{ ...completeStory, state }} />);

    const row = screen.getByText(label).closest('li');
    expect(row?.hasAttribute('aria-label')).toBe(false);
    expect(row?.textContent).toContain('✓ Pass');
    expect(screen.getByText('6 of 6 gates passing')).toBeTruthy();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('shows a four-row loading state before errors or data', () => {
    render(<LifecycleChecklist loading error story={completeStory} />);

    const status = screen.getByRole('status', { name: 'Loading lifecycle gates' });
    expect(status.querySelectorAll('[aria-hidden="true"]')).toHaveLength(4);
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.queryByRole('list')).toBeNull();
  });

  it.each([
    [true, 'Could not load lifecycle gates.'],
    ['Connection lost', 'Connection lost'],
  ] as const)('shows an alert and retries for error %s', (error, message) => {
    const onRetry = vi.fn();
    render(<LifecycleChecklist error={error} onRetry={onRetry} story={completeStory} />);

    const alert = screen.getByRole('alert');
    expect(within(alert).getByText(message)).toBeTruthy();
    expect(screen.queryByRole('list')).toBeNull();
    fireEvent.click(within(alert).getByRole('button', { name: 'Retry' }));
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it.each([{ story: null }, {}, { story: completeStory, gates: [] }])(
    'shows the empty state for %j',
    (props) => {
      render(<LifecycleChecklist {...props} />);

      expect(screen.getByRole('status').textContent).toBe('No lifecycle data available.');
      expect(screen.queryByRole('list')).toBeNull();
    }
  );

  it('uses supplied gates and keeps the card and failing row responsive', () => {
    const { container } = render(
      <LifecycleChecklist
        story={completeStory}
        gates={[
          { key: 'custom_gate', label: 'Custom gate', passed: false, fixTarget: 'custom_field' },
        ]}
      />
    );

    const card = screen.getByRole('region', { name: 'Lifecycle v2' });
    expect([...card.classList]).toEqual(
      expect.arrayContaining(['w-full', 'max-w-full', 'min-w-0', 'space-y-3'])
    );
    const row = within(card).getByRole('listitem', {
      name: 'Custom gate failing — fix custom_field',
    });
    expect([...row.classList]).toEqual(
      expect.arrayContaining(['flex-col', 'sm:flex-row', 'break-words', 'min-w-0'])
    );
    expect([...within(row).getByText('Custom gate').classList]).toEqual(
      expect.arrayContaining(['break-words', 'wrap-anywhere'])
    );
    const button = within(row).getByRole('button', { name: 'Fix custom_field' });
    expect([...button.classList]).toEqual(
      expect.arrayContaining(['min-h-11', 'w-full', 'sm:w-auto'])
    );
    fireEvent.click(button);
    expect(within(card).getByText('0 of 1 gates passing')).toBeTruthy();
    expect(container.innerHTML).not.toMatch(/(?:w-\[\d+px\]|text-\[1[01]px\])/);
  });
});
