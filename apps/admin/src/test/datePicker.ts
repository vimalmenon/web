import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

export function calendarDayName(iso: string) {
  const date = new Date(`${iso}T00:00:00`);
  const month = date.toLocaleDateString('en-US', { month: 'long' });
  return new RegExp(`${month} ${date.getDate()}(?:st|nd|rd|th)?, ${date.getFullYear()}`);
}

export function datePickerDisplay(iso: string) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

export async function openDatePickerMonth(trigger: HTMLElement, iso: string) {
  const user = userEvent.setup();
  await user.click(trigger);
  const dialog = within(screen.getByRole('dialog', { name: 'Choose a date' }));
  const targetMonth = iso.slice(0, 7);
  let grid = dialog.getByRole('grid');
  for (;;) {
    const month = grid.querySelector('[data-day]:not([data-outside])')?.getAttribute('data-day');
    if (!month) throw new Error('Calendar has no days in the displayed month');
    const displayedMonth = month.slice(0, 7);
    if (displayedMonth === targetMonth) return { user, dialog, grid: within(grid) };

    const direction = displayedMonth < targetMonth ? 'next' : 'previous';
    const nav = dialog.getByRole('button', { name: new RegExp(`${direction} month`, 'i') });
    if (nav.getAttribute('aria-disabled') === 'true') {
      throw new Error(`Cannot navigate from ${displayedMonth} to ${targetMonth}`);
    }
    await user.click(nav);
    grid = dialog.getByRole('grid');
  }
}

export async function chooseDatePickerDay(trigger: HTMLElement, iso: string) {
  const { user, grid } = await openDatePickerMonth(trigger, iso);
  await user.click(grid.getByRole('button', { name: calendarDayName(iso) }));
}
