import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DatePicker } from './date-picker';

afterEach(cleanup);

function day(name: RegExp) {
  return within(screen.getByRole('grid')).getByRole<HTMLButtonElement>('button', { name });
}

describe('DatePicker', () => {
  it('displays the placeholder or the selected local date', () => {
    const onChange = vi.fn();
    const { rerender } = render(<DatePicker value="" onChange={onChange} />);
    expect(screen.getByRole('button', { name: 'Pick a date' })).toBeTruthy();

    rerender(<DatePicker value="" placeholder="Choose a start" onChange={onChange} />);
    expect(screen.getByRole('button', { name: 'Choose a start' })).toBeTruthy();

    rerender(<DatePicker value="2026-01-15" onChange={onChange} />);
    expect(screen.getByRole('button', { name: 'January 15, 2026' })).toBeTruthy();
  });

  it('selects a day as a local ISO date and closes the popover', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<DatePicker value="" min="2026-01-01" onChange={onChange} />);

    await user.click(screen.getByRole('button', { name: 'Pick a date' }));
    await user.click(day(/January 15th, 2026/));

    expect(onChange).toHaveBeenCalledExactlyOnceWith('2026-01-15');
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it.each(['', '2026-01-15'])('clears "%s" and closes the popover', async (value) => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<DatePicker value={value} onChange={onChange} />);

    await user.click(screen.getByRole('button'));
    await user.click(screen.getByRole('button', { name: 'Clear' }));

    expect(onChange).toHaveBeenCalledExactlyOnceWith('');
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('enforces inclusive date bounds and stops navigation at the boundary months', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<DatePicker value="" min="2026-01-10" max="2026-02-20" onChange={onChange} />);
    await user.click(screen.getByRole('button', { name: 'Pick a date' }));

    const previous = screen.getByRole('button', { name: /previous month/i });
    const next = screen.getByRole('button', { name: /next month/i });
    expect(previous.getAttribute('aria-disabled')).toBe('true');
    expect(day(/January 9th, 2026/).disabled).toBe(true);
    expect(day(/January 10th, 2026/).disabled).toBe(false);
    await user.click(day(/January 9th, 2026/));
    expect(onChange).not.toHaveBeenCalled();

    await user.click(next);
    expect(next.getAttribute('aria-disabled')).toBe('true');
    expect(day(/February 20th, 2026/).disabled).toBe(false);
    expect(day(/February 21st, 2026/).disabled).toBe(true);
  });

  it('does not open when disabled', async () => {
    const user = userEvent.setup();
    render(<DatePicker value="" disabled onChange={vi.fn()} />);
    const trigger = screen.getByRole<HTMLButtonElement>('button');

    expect(trigger.disabled).toBe(true);
    await user.click(trigger);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('disables ISO strings and Date objects, or dates matched by a predicate', async () => {
    const user = userEvent.setup();
    const props = { value: '2026-01-15', onChange: vi.fn() };
    const { rerender } = render(
      <DatePicker {...props} disabledDates={['2026-01-20', new Date(2026, 0, 21)]} />
    );
    await user.click(screen.getByRole('button'));
    expect(day(/January 20th, 2026/).disabled).toBe(true);
    expect(day(/January 21st, 2026/).disabled).toBe(true);

    rerender(<DatePicker {...props} disabledDates={(date) => date.getDate() === 22} />);
    expect(day(/January 21st, 2026/).disabled).toBe(false);
    expect(day(/January 22nd, 2026/).disabled).toBe(true);
  });

  it('associates the label and error with the trigger without dropping existing descriptions', () => {
    render(
      <>
        <p id="date-hint">Use a business day</p>
        <DatePicker
          value=""
          onChange={vi.fn()}
          label="Start date"
          error="Choose a valid date"
          aria-describedby="date-hint"
        />
      </>
    );
    const trigger = screen.getByRole('button', { name: 'Start date' });
    const error = screen.getByRole('alert');
    expect(error.textContent).toBe('Choose a valid date');
    expect(trigger.getAttribute('aria-invalid')).toBe('true');
    expect(trigger.getAttribute('aria-describedby')).toBe(`date-hint ${error.id}`);
  });

  it('keeps touch targets and a viewport-constrained popover', async () => {
    const user = userEvent.setup();
    render(<DatePicker value="2026-01-15" onChange={vi.fn()} />);
    const trigger = screen.getByRole('button');
    expect(trigger.classList.contains('min-h-11')).toBe(true);
    await user.click(trigger);

    const dialog = screen.getByRole('dialog');
    expect([...dialog.classList]).toEqual(
      expect.arrayContaining(['w-auto', 'max-w-[calc(100vw-2rem)]'])
    );
    expect(dialog.className).not.toMatch(/\bw-\[\d/);
    expect(screen.getByRole('grid').closest('.rdp-root')?.classList.contains('p-3')).toBe(true);
    expect([...day(/January 15th, 2026/).classList]).toEqual(
      expect.arrayContaining(['min-h-11', 'min-w-11', 'h-11', 'w-11'])
    );
  });

  it.each(['{Enter}', ' ', '{ArrowDown}'])(
    'opens with %j, moves focus with arrows, and supports Enter and Escape',
    async (key) => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      render(<DatePicker value="2026-01-15" onChange={onChange} />);
      const trigger = screen.getByRole('button');
      await user.tab();
      await user.keyboard(key);

      expect(document.activeElement).toBe(day(/January 15th, 2026/));
      await user.keyboard('{ArrowRight}');
      expect(document.activeElement).toBe(day(/January 16th, 2026/));
      await user.keyboard('{Enter}');
      expect(onChange).toHaveBeenCalledExactlyOnceWith('2026-01-16');
      expect(screen.queryByRole('dialog')).toBeNull();
      expect(document.activeElement).toBe(trigger);

      await user.keyboard(key);
      expect(screen.getByRole('dialog')).toBeTruthy();
      await user.keyboard('{Escape}');
      expect(screen.queryByRole('dialog')).toBeNull();
      expect(document.activeElement).toBe(trigger);
    }
  );
});
