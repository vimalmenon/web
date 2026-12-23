import '@testing-library/jest-dom/vitest';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Link, MemoryRouter, useLocation } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from './dropdown-menu';

afterEach(cleanup);

function CurrentPath() {
  return <p>{useLocation().pathname}</p>;
}

function renderMenu() {
  const onSelect = vi.fn();
  const onDisabledSelect = vi.fn();
  const { container } = render(
    <MemoryRouter>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button type="button">Open actions</button>
        </DropdownMenuTrigger>
        <DropdownMenuContent aria-label="Actions">
          <DropdownMenuLabel>Manage account</DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuGroup>
            <DropdownMenuItem asChild>
              <Link to="/settings">Settings</Link>
            </DropdownMenuItem>
            <DropdownMenuItem disabled onSelect={onDisabledSelect}>
              Unavailable
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={onSelect}>Sign out</DropdownMenuItem>
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
      <CurrentPath />
    </MemoryRouter>
  );
  return {
    container,
    onDisabledSelect,
    onSelect,
    trigger: screen.getByRole('button', { name: 'Open actions' }),
  };
}

describe('DropdownMenu', () => {
  it('portals a named menu and supports keyboard selection while skipping disabled items', async () => {
    const user = userEvent.setup();
    const { container, onDisabledSelect, onSelect } = renderMenu();
    await user.tab();
    await user.keyboard('{ArrowDown}');

    const menu = screen.getByRole('menu', { name: 'Actions' });
    expect(document.body).toContainElement(menu);
    expect(container).not.toContainElement(menu);
    expect(menu).toHaveClass('min-w-48', 'max-w-[calc(100vw-2rem)]');
    expect(within(menu).getByText('Manage account')).toBeVisible();
    expect(within(menu).getByRole('separator')).toBeInTheDocument();
    expect(within(menu).getByRole('menuitem', { name: 'Settings' })).toHaveFocus();
    expect(within(menu).getByRole('menuitem', { name: 'Unavailable' })).toHaveAttribute(
      'aria-disabled',
      'true'
    );

    await user.keyboard('{ArrowDown}');
    expect(within(menu).getByRole('menuitem', { name: 'Sign out' })).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onDisabledSelect).not.toHaveBeenCalled();
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('dismisses on Escape or outside pointer and follows an asChild link', async () => {
    const user = userEvent.setup();
    const { trigger } = renderMenu();
    await user.click(trigger);
    expect(screen.getByRole('menu', { name: 'Actions' })).toBeVisible();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    await waitFor(() => expect(trigger).toHaveFocus());

    await user.click(trigger);
    expect(screen.getByRole('menu', { name: 'Actions' })).toBeVisible();
    await user.pointer({ keys: '[MouseLeft]', target: document.documentElement });
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();

    await user.click(trigger);
    const link = screen.getByRole('menuitem', { name: 'Settings' });
    expect(link).toHaveAttribute('href', '/settings');
    await user.click(link);
    expect(screen.getByText('/settings')).toBeVisible();
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });
});
