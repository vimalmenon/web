import '@testing-library/jest-dom/vitest';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from './sheet';

afterEach(cleanup);

describe('Sheet', () => {
  it('portals an accessible bottom sheet and closes on Escape', async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    const { container } = render(
      <Sheet onOpenChange={onOpenChange}>
        <SheetTrigger asChild>
          <button type="button">Open filters</button>
        </SheetTrigger>
        <SheetContent side="bottom">
          <SheetHeader>
            <SheetTitle>Filters</SheetTitle>
            <SheetDescription>Refine the list.</SheetDescription>
          </SheetHeader>
          <button type="button">Apply</button>
        </SheetContent>
      </Sheet>
    );

    await user.click(screen.getByRole('button', { name: 'Open filters' }));

    const dialog = screen.getByRole('dialog', { name: 'Filters' });
    expect(container).not.toContainElement(dialog);
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(dialog).toHaveAccessibleDescription('Refine the list.');
    expect(dialog).toHaveClass('inset-x-0', 'bottom-0', 'rounded-t-card');
    expect(dialog.previousElementSibling).toHaveClass('fixed', 'inset-0', 'z-50', 'bg-black/50');
    expect(within(dialog).getByRole('button', { name: 'Apply' })).toHaveFocus();

    await user.keyboard('{Escape}');
    expect(onOpenChange.mock.calls).toEqual([[true], [false]]);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole('button', { name: 'Open filters' })).toHaveFocus());
  });

  it('supports side variants and the default close button', async () => {
    const user = userEvent.setup();
    function ControlledSheet() {
      const [open, setOpen] = useState(true);
      return (
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetContent side="right" aria-label="Details">
            <SheetTitle>Details</SheetTitle>
          </SheetContent>
        </Sheet>
      );
    }
    render(<ControlledSheet />);

    const dialog = screen.getByRole('dialog', { name: 'Details' });
    expect(dialog).toHaveClass('inset-y-0', 'right-0', 'border-l');
    await user.click(within(dialog).getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
