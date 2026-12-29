import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { MobileFilterSheet } from './MobileFilterSheet';

afterEach(cleanup);

function Harness({ title = 'Filter epics' }: { title?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <output data-testid="open-state">{open ? 'open' : 'closed'}</output>
      <MobileFilterSheet
        open={open}
        onOpenChange={setOpen}
        title={title}
        trigger={<button type="button">Open filters</button>}
      >
        <label className="flex flex-col gap-1 text-sm">
          State
          <select aria-label="State" className="min-h-11 w-full">
            <option value="all">All</option>
            <option value="Done">Done</option>
          </select>
        </label>
        <button type="button" className="min-h-11">
          Apply filters
        </button>
      </MobileFilterSheet>
    </>
  );
}

async function openSheet() {
  const user = userEvent.setup();
  await user.click(screen.getByRole('button', { name: 'Open filters' }));
  return screen.getByRole('dialog', { name: 'Filter epics' });
}

describe('MobileFilterSheet', () => {
  it('renders an accessible bottom sheet with a drag handle and animation classes', async () => {
    render(<Harness />);
    const dialog = await openSheet();
    expect(dialog).toHaveAttribute('data-side', 'bottom');
    expect(dialog).toHaveClass(
      'inset-x-0',
      'bottom-0',
      'rounded-t-card',
      'md:hidden',
      'data-[state=open]:animate-in',
      'data-[state=closed]:animate-out',
      'data-[state=open]:slide-in-from-bottom',
      'data-[state=closed]:slide-out-to-bottom',
      'duration-200'
    );
    expect(screen.getByTestId('mobile-filter-drag-handle')).toHaveClass(
      'h-1.5',
      'w-12',
      'rounded-full'
    );
    expect(within(dialog).getByRole('combobox', { name: 'State' })).toHaveClass('min-h-11');
    expect(within(dialog).getByRole('button', { name: 'Apply filters' })).toHaveClass('min-h-11');
    expect(within(dialog).getByRole('button', { name: 'Close filters' })).toHaveClass(
      'min-h-11',
      'min-w-11'
    );
  });

  it('closes when swiped down past the threshold and stays open on a small drag', async () => {
    render(<Harness />);
    const dialog = await openSheet();
    const touch = (clientY: number) => ({ clientX: 0, clientY });

    fireEvent.touchStart(dialog, { touches: [touch(100)], changedTouches: [touch(100)] });
    fireEvent.touchMove(dialog, { touches: [touch(150)], changedTouches: [touch(150)] });
    fireEvent.touchEnd(dialog, { touches: [touch(150)], changedTouches: [touch(150)] });
    expect(screen.getByTestId('open-state')).toHaveTextContent('open');
    expect(screen.getByRole('dialog', { name: 'Filter epics' })).toBeInTheDocument();

    fireEvent.touchStart(dialog, { touches: [touch(100)], changedTouches: [touch(100)] });
    fireEvent.touchMove(dialog, { touches: [touch(250)], changedTouches: [touch(250)] });
    fireEvent.touchEnd(dialog, { touches: [touch(250)], changedTouches: [touch(250)] });

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(screen.getByTestId('open-state')).toHaveTextContent('closed');
  });

  it('closes via the close button and via clicking outside', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    let dialog = await openSheet();
    await user.click(within(dialog).getByRole('button', { name: 'Close filters' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByTestId('open-state')).toHaveTextContent('closed');

    dialog = await openSheet();
    const overlay = dialog.previousElementSibling;
    expect(overlay).not.toBeNull();
    await new Promise((resolve) => setTimeout(resolve, 0));
    fireEvent.pointerDown(overlay as Element, {
      button: 0,
      pointerId: 1,
      isPrimary: true,
      pointerType: 'mouse',
    });
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });
});
