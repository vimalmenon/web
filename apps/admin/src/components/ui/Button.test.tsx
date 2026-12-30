import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Button as DirectButton } from './Button';
import { Button, type ButtonProps } from './index';

afterEach(cleanup);

describe('Button', () => {
  it('re-exports the same Button implementation from the UI barrel', () => {
    expect(DirectButton).toBe(Button);
  });

  it('renders a native button element by default and responds to user clicks', async () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Save</Button>);

    const button = screen.getByRole('button', { name: 'Save' });
    expect(button.tagName).toBe('BUTTON');
    expect(button.getAttribute('href')).toBeNull();

    const user = userEvent.setup();
    await user.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('inherits min-h-11 and w-full sm:w-auto as base touch-target and mobile-stacking classes', () => {
    render(<Button>Save</Button>);

    const button = screen.getByRole('button', { name: 'Save' });
    expect(button.classList.contains('min-h-11')).toBe(true);
    expect(button.classList.contains('w-full')).toBe(true);
    expect(button.classList.contains('sm:w-auto')).toBe(true);
  });

  it('activates the native button with Enter and Space after tabbing to it', async () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Save</Button>);

    const button = screen.getByRole('button', { name: 'Save' });
    expect(button.tagName).toBe('BUTTON');

    const user = userEvent.setup();
    await user.tab();
    expect(document.activeElement).toBe(button);

    await user.keyboard('{Enter}');
    expect(onClick).toHaveBeenCalledTimes(1);
    await user.keyboard(' ');
    expect(onClick).toHaveBeenCalledTimes(2);
  });

  it('renders an anchor element with the same styling when href is passed', async () => {
    const onClick = vi.fn();
    render(
      <Button href="/stories/backlog" variant="primary" onClick={onClick}>
        Backlog
      </Button>
    );

    const link = screen.getByRole('link', { name: 'Backlog' });
    expect(link.tagName).toBe('A');
    expect(link.getAttribute('href')).toBe('/stories/backlog');
    expect(link.classList.contains('min-h-11')).toBe(true);
    expect(link.classList.contains('w-full')).toBe(true);
    expect(link.classList.contains('sm:w-auto')).toBe(true);
    expect(screen.queryByRole('button', { name: 'Backlog' })).toBeNull();

    // jsdom does not support page navigation.
    link.addEventListener('click', (event) => event.preventDefault(), { once: true });
    const user = userEvent.setup();
    await user.click(link);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('renders ariaLabel as aria-label on icon-only buttons and links', () => {
    render(
      <>
        <Button iconOnly ariaLabel="Refresh">
          <span aria-hidden="true">+</span>
        </Button>
        <Button href="/new" iconOnly ariaLabel="Create story">
          <span aria-hidden="true">+</span>
        </Button>
      </>
    );

    const button = screen.getByRole('button', { name: 'Refresh' });
    expect(button.getAttribute('aria-label')).toBe('Refresh');

    const link = screen.getByRole('link', { name: 'Create story' });
    expect(link.getAttribute('aria-label')).toBe('Create story');
    expect(link.getAttribute('href')).toBe('/new');
  });

  it('keeps its minimum height and switches from full width to auto at sm', () => {
    render(<Button>Save</Button>);

    const button = screen.getByRole('button', { name: 'Save' });
    expect(button.classList.contains('min-h-11')).toBe(true);
    expect(button.classList.contains('w-full')).toBe(true);
    expect(button.classList.contains('sm:w-auto')).toBe(true);
    expect(button.classList.contains('sm:min-h-0')).toBe(false);
  });

  it('preserves the small size and primary variant classes', () => {
    render(
      <Button size="sm" variant="primary">
        Save
      </Button>
    );

    const { className } = screen.getByRole('button', { name: 'Save' });
    expect(className.includes('px-2.5')).toBe(true);
    expect(className.includes(' bg-primary ')).toBe(true);
  });

  it('still forwards legacy aria-label on a non-icon-only button', () => {
    render(<Button aria-label="Add item">Add</Button>);

    const button = screen.getByRole('button', { name: 'Add item' });
    expect(button.getAttribute('aria-label')).toBe('Add item');
  });

  it('prefers ariaLabel over legacy aria-label when both are provided', () => {
    render(
      <Button ariaLabel="Add item" aria-label="Legacy label">
        Add
      </Button>
    );

    expect(screen.getByRole('button', { name: 'Add item' })).toBeTruthy();
  });

  it('gives icon-only buttons a centered 44px target with a focus outline and ring', () => {
    render(
      <Button iconOnly ariaLabel="Add item">
        <span aria-hidden="true">+</span>
      </Button>
    );

    const button = screen.getByRole('button', { name: 'Add item' });
    expect([...button.classList]).toEqual(
      expect.arrayContaining([
        'justify-center',
        'min-h-11',
        'min-w-11',
        'focus-visible:outline-2',
        'focus-visible:outline-offset-2',
        'focus-visible:outline-primary',
        'focus-visible:ring-2',
        'focus-visible:ring-offset-2',
      ])
    );
    expect(button.getAttribute('aria-label')).toBe('Add item');
  });

  it.each([
    { role: 'button', href: undefined },
    { role: 'link', href: '/new' },
  ])('keeps the icon-only $role accessible and focus-visible', ({ role, href }) => {
    render(
      <Button href={href} iconOnly ariaLabel="Add item">
        <span aria-hidden="true">+</span>
      </Button>
    );

    const control = screen.getByRole(role, { name: 'Add item' });
    expect([...control.classList]).toEqual(
      expect.arrayContaining([
        'min-h-11',
        'min-w-11',
        'focus-visible:ring-2',
        'focus-visible:ring-offset-2',
      ])
    );
    expect(control.className).not.toContain('outline-none');
    expect(control.getAttribute('aria-label')).toBe('Add item');
    expect(within(control).getByText('+').getAttribute('aria-hidden')).toBe('true');
  });

  it('requires ariaLabel only on icon-only Button at the type level', () => {
    // @ts-expect-error icon-only Button requires ariaLabel
    const missingLabel: ButtonProps = {
      iconOnly: true,
      children: <span aria-hidden="true">+</span>,
    };
    expect(missingLabel.iconOnly).toBe(true);

    // @ts-expect-error href and legacy aria-label do not satisfy the ariaLabel requirement
    const missingLinkLabel: ButtonProps = {
      iconOnly: true,
      href: '/x',
      'aria-label': 'Add item',
      children: missingLabel.children,
    };
    expect(missingLinkLabel.iconOnly).toBe(true);

    const textButton: ButtonProps = { children: 'Save' };
    render(<Button {...textButton} />);
    expect(screen.getByRole('button', { name: 'Save' }).getAttribute('aria-label')).toBeNull();
  });

  it('forwards the submit type to the native button', () => {
    render(<Button type="submit">Save</Button>);

    const el = screen.getByRole('button', { name: 'Save' });
    expect(el.getAttribute('type')).toBe('submit');
  });

  it('forwards a custom className to the native button', () => {
    render(<Button className="my-custom-class">Save</Button>);

    const { className } = screen.getByRole('button', { name: 'Save' });
    expect(className.includes('my-custom-class')).toBe(true);
  });
});
