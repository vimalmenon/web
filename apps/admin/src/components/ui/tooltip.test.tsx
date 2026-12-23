import '@testing-library/jest-dom/vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Tooltip, TooltipContent, TooltipTrigger } from './tooltip';

afterEach(cleanup);

describe('Tooltip', () => {
  it('opens on focus without a provider and links the portaled hint to the trigger', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <Tooltip>
        <TooltipTrigger asChild>
          <button type="button">Notifications</button>
        </TooltipTrigger>
        <TooltipContent>See unread notifications</TooltipContent>
      </Tooltip>
    );

    const trigger = screen.getByRole('button', { name: 'Notifications' });
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    await user.tab();
    const tooltip = screen.getByRole('tooltip');
    expect(tooltip).toHaveTextContent('See unread notifications');
    expect(document.body).toContainElement(tooltip);
    expect(container).not.toContainElement(tooltip);
    expect(tooltip.closest('[data-state="instant-open"]')).toHaveClass('max-w-[calc(100vw-2rem)]');
    expect(trigger).toHaveAttribute('aria-describedby', tooltip.id);
    expect(trigger).toHaveAccessibleDescription('See unread notifications');

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    expect(trigger).not.toHaveAttribute('aria-describedby');
    expect(trigger).toHaveFocus();
  });

  it('shows a zero-delay hover hint and forwards open changes', async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    render(
      <Tooltip delayDuration={0} onOpenChange={onOpenChange}>
        <TooltipTrigger>Delete</TooltipTrigger>
        <TooltipContent>Delete this message</TooltipContent>
      </Tooltip>
    );

    await user.hover(screen.getByRole('button', { name: 'Delete' }));
    expect(screen.getByRole('tooltip')).toHaveTextContent('Delete this message');
    expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(true);
  });
});
