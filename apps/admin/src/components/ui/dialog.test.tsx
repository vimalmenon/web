import '@testing-library/jest-dom/vitest';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from './dialog';

afterEach(cleanup);

describe('Dialog', () => {
  it('portals an accessible modal, traps focus and restores it on Escape', async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    const { container } = render(
      <Dialog onOpenChange={onOpenChange}>
        <DialogTrigger asChild>
          <button type="button">Open settings</button>
        </DialogTrigger>
        <DialogContent>
          <DialogTitle>Settings</DialogTitle>
          <DialogDescription>Manage your preferences.</DialogDescription>
          <button type="button">Apply</button>
        </DialogContent>
      </Dialog>
    );

    const trigger = screen.getByRole('button', { name: 'Open settings' });
    await user.click(trigger);

    const dialog = screen.getByRole('dialog', { name: 'Settings' });
    const apply = within(dialog).getByRole('button', { name: 'Apply' });
    const close = within(dialog).getByRole('button', { name: 'Close' });
    expect(document.body).toContainElement(dialog);
    expect(container).not.toContainElement(dialog);
    expect(dialog).toHaveAccessibleDescription('Manage your preferences.');
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(dialog).toHaveClass('max-w-[calc(100vw-2rem)]', 'max-h-[calc(100dvh-2rem)]');
    expect(dialog.previousElementSibling).toHaveClass('fixed', 'inset-0', 'z-50', 'bg-black/50');
    expect(apply).toHaveFocus();
    await user.tab();
    expect(close).toHaveFocus();
    await user.tab();
    expect(apply).toHaveFocus();

    await user.keyboard('{Escape}');
    expect(onOpenChange.mock.calls).toEqual([[true], [false]]);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await waitFor(() => expect(trigger).toHaveFocus());
  });

  it('closes a controlled dialog without a trigger using its default close button', async () => {
    function ControlledDialog() {
      const [open, setOpen] = useState(true);
      return (
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogContent>
            <DialogTitle>Preview</DialogTitle>
            <DialogDescription>Read the preview.</DialogDescription>
          </DialogContent>
        </Dialog>
      );
    }

    const user = userEvent.setup();
    render(<ControlledDialog />);

    const dialog = screen.getByRole('dialog', { name: 'Preview' });
    await user.click(within(dialog).getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
